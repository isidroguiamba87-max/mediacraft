import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  addRoomMessage,
  findParticipant,
  getRoomByToken,
  joinRoom,
  listRoomMessages,
  listRoomParticipants,
  publicRoomInfo,
  roomState,
} from "@/lib/supabase/panelRoom";

/**
 * Panelists' chat room (2026-11-29). Everything goes through the room's
 * private link token; a wrong / replaced token gets a 404.
 *
 * GET  — the room's state (seats taken / limit, open window, contact). With
 *        the browser's key in `x-panel-key` and a seat in the room, also who
 *        is inside and the messages.
 * POST — `{action:"join", name, key}` takes a seat if there is one (409
 *        "full" otherwise); `{action:"message", key, message}` posts.
 */
const key = z.string().min(16).max(128);
const postSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("join"), name: z.string().trim().min(1).max(80), key }),
  z.object({ action: z.literal("message"), key, message: z.string().trim().min(1).max(2000) }),
]);

type Params = { params: Promise<{ eventId: string; token: string }> };
const noStore = { "Cache-Control": "no-store" };

async function loadRoom(eventId: string, token: string) {
  if (!isSupabaseConfigured) return { error: NextResponse.json({ error: "unavailable" }, { status: 503 }) };
  try {
    const room = await getRoomByToken(eventId, token);
    if (!room) return { error: NextResponse.json({ error: "not found" }, { status: 404 }) };
    return { room };
  } catch {
    return { error: NextResponse.json({ error: "unavailable" }, { status: 503 }) };
  }
}

export async function GET(req: Request, { params }: Params) {
  const { eventId, token } = await params;
  const { room, error } = await loadRoom(eventId, token);
  if (!room) return error;

  try {
    const [info, me] = await Promise.all([
      publicRoomInfo(room),
      findParticipant(room.id, req.headers.get("x-panel-key") ?? ""),
    ]);
    if (!me) return NextResponse.json({ room: info, me: null }, { headers: noStore });
    const [participants, messages] = await Promise.all([listRoomParticipants(room.id), listRoomMessages(room.id)]);
    return NextResponse.json(
      { room: info, me: { id: me.id, name: me.name }, participants, messages },
      { headers: noStore },
    );
  } catch {
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: Params) {
  const { eventId, token } = await params;
  const limited = rateLimit(`panel:${clientIp(req)}`, { limit: 30, windowMs: 60 * 1000 });
  if (!limited.ok) return NextResponse.json({ error: "too many requests" }, { status: 429 });

  const { room, error } = await loadRoom(eventId, token);
  if (!room) return error;

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  const body = parsed.data;

  try {
    if (body.action === "join") {
      const status = await joinRoom(room.id, body.name, body.key);
      if (status === "joined" || status === "already") return NextResponse.json({ ok: true });
      if (status === "full") return NextResponse.json({ error: "full" }, { status: 409 });
      if (status === "not_open" || status === "closed") return NextResponse.json({ error: status }, { status: 403 });
      return NextResponse.json({ error: "not found" }, { status: 404 });
    }

    const me = await findParticipant(room.id, body.key);
    if (!me) return NextResponse.json({ error: "not a participant" }, { status: 403 });
    const state = roomState(room);
    if (state !== "open") return NextResponse.json({ error: state === "closed" ? "closed" : "not_open" }, { status: 403 });
    await addRoomMessage(room, me, body.message);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
