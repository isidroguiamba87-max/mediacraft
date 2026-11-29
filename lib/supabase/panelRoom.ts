import { createHash, randomBytes } from "node:crypto";
import { createClient } from "./server";
import { createServiceClient } from "./service";
import { logAdminAction } from "./auditLog";

/**
 * Panelists' chat rooms (2026-11-29, replaces the single link per event of
 * 2026-11-13). The admin creates as many rooms per event as needed — for
 * the whole event or one panel, optionally capped at N people and open only
 * between two moments — each with its own private link. People join with a
 * name; the first N to join take the seats (`join_panel_room` in SQL does
 * the count + insert atomically) and anyone after that is told the group is
 * full and given the organisers' phone / WhatsApp.
 *
 * Admin helpers use the admin session (RLS); the public side uses the
 * service client, and only after the link token has been checked.
 */

export type RoomScope = "all" | "session";
export type RoomState = "scheduled" | "open" | "closed";

export interface PanelRoomRow {
  id: string;
  eventId: string;
  token: string;
  title: string;
  scope: RoomScope;
  sessionLabel: string | null;
  maxParticipants: number | null;
  opensAt: string | null;
  closesAt: string | null;
  contactPhone: string | null;
  contactWhatsapp: string | null;
  createdAt: string;
}

export interface PanelParticipant {
  id: string;
  name: string;
  joinedAt: string;
  lastSeenAt: string;
}

export interface PanelMessage {
  id: string;
  name: string;
  message: string;
  createdAt: string;
  participantId: string | null;
}

/** What the public page knows about a room (never the token or other ids). */
export interface PublicRoomInfo {
  title: string;
  scope: RoomScope;
  sessionLabel: string | null;
  maxParticipants: number | null;
  count: number;
  opensAt: string | null;
  closesAt: string | null;
  state: RoomState;
  full: boolean;
  contactPhone: string | null;
  contactWhatsapp: string | null;
}

const ROOM_COLS =
  "id, event_id, token, title, scope, session_label, max_participants, opens_at, closes_at, contact_phone, contact_whatsapp, created_at";

type RoomDbRow = {
  id: string;
  event_id: string;
  token: string;
  title: string;
  scope: string;
  session_label: string | null;
  max_participants: number | null;
  opens_at: string | null;
  closes_at: string | null;
  contact_phone: string | null;
  contact_whatsapp: string | null;
  created_at: string;
};

const toRoom = (r: RoomDbRow): PanelRoomRow => ({
  id: r.id,
  eventId: r.event_id,
  token: r.token,
  title: r.title,
  scope: r.scope === "session" ? "session" : "all",
  sessionLabel: r.session_label,
  maxParticipants: r.max_participants,
  opensAt: r.opens_at,
  closesAt: r.closes_at,
  contactPhone: r.contact_phone,
  contactWhatsapp: r.contact_whatsapp,
  createdAt: r.created_at,
});

type MsgDbRow = { id: string; name: string; message: string; created_at: string; participant_id?: string | null };
const toMessage = (r: MsgDbRow): PanelMessage => ({
  id: r.id,
  name: r.name,
  message: r.message,
  createdAt: r.created_at,
  participantId: r.participant_id ?? null,
});

const newToken = () => randomBytes(18).toString("base64url");
/** The browser keeps a random key per room; only its hash is stored. */
export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

export function roomState(room: Pick<PanelRoomRow, "opensAt" | "closesAt">, now = Date.now()): RoomState {
  if (room.opensAt && now < Date.parse(room.opensAt)) return "scheduled";
  if (room.closesAt && now >= Date.parse(room.closesAt)) return "closed";
  return "open";
}

// ---------------------------------------------------------------- admin

export interface RoomInput {
  title: string;
  scope: RoomScope;
  sessionLabel: string | null;
  maxParticipants: number | null;
  opensAt: string | null;
  closesAt: string | null;
  contactPhone: string | null;
  contactWhatsapp: string | null;
}

export interface AdminRoom extends PanelRoomRow {
  state: RoomState;
  participants: PanelParticipant[];
  messages: PanelMessage[];
}

/** Admin: every room of an event (oldest first) with who joined and what was said. */
export async function listRoomsAdmin(eventId: string): Promise<AdminRoom[]> {
  const supabase = await createClient();
  const { data: rooms, error } = await supabase
    .from("panel_rooms")
    .select(ROOM_COLS)
    .eq("event_id", eventId)
    .order("created_at", { ascending: true });
  if (error) throw error;
  const ids = (rooms ?? []).map((r) => r.id as string);
  if (ids.length === 0) return [];

  const [{ data: people, error: e1 }, { data: msgs, error: e2 }] = await Promise.all([
    supabase
      .from("panel_room_participants")
      .select("id, room_id, name, joined_at, last_seen_at")
      .in("room_id", ids)
      .order("joined_at", { ascending: true }),
    supabase
      .from("panel_messages")
      .select("id, room_id, name, message, created_at, participant_id")
      .in("room_id", ids)
      .order("created_at", { ascending: true }),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;

  return (rooms as RoomDbRow[]).map((r) => ({
    ...toRoom(r),
    state: roomState(toRoom(r)),
    participants: (people ?? [])
      .filter((p) => p.room_id === r.id)
      .map((p) => ({ id: p.id, name: p.name, joinedAt: p.joined_at, lastSeenAt: p.last_seen_at })),
    messages: (msgs ?? []).filter((m) => m.room_id === r.id).map(toMessage),
  }));
}

export async function createRoom(eventId: string, input: RoomInput): Promise<void> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("panel_rooms")
    .insert({
      event_id: eventId,
      token: newToken(),
      title: input.title,
      scope: input.scope,
      session_label: input.scope === "session" ? input.sessionLabel : null,
      max_participants: input.maxParticipants,
      opens_at: input.opensAt,
      closes_at: input.closesAt,
      contact_phone: input.contactPhone,
      contact_whatsapp: input.contactWhatsapp,
    })
    .select("id")
    .single();
  if (error) throw error;
  await logAdminAction("panel_room.create", `panel_rooms:${data.id}`);
}

/** Admin: change a room's settings. Lowering the limit below the people
 * already inside doesn't remove anyone — it only stops new people joining. */
export async function updateRoom(roomId: string, input: RoomInput): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("panel_rooms")
    .update({
      title: input.title,
      scope: input.scope,
      session_label: input.scope === "session" ? input.sessionLabel : null,
      max_participants: input.maxParticipants,
      opens_at: input.opensAt,
      closes_at: input.closesAt,
      contact_phone: input.contactPhone,
      contact_whatsapp: input.contactWhatsapp,
    })
    .eq("id", roomId);
  if (error) throw error;
  await logAdminAction("panel_room.update", `panel_rooms:${roomId}`);
}

/** Admin: a new link for the room (the old one stops working; people
 * already inside need the new link too). */
export async function regenerateRoomToken(roomId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("panel_rooms").update({ token: newToken() }).eq("id", roomId);
  if (error) throw error;
  await logAdminAction("panel_room.new_link", `panel_rooms:${roomId}`);
}

/** Admin: deletes the room, its participants and messages. */
export async function deleteRoom(roomId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("panel_rooms").delete().eq("id", roomId);
  if (error) throw error;
  await logAdminAction("panel_room.delete", `panel_rooms:${roomId}`);
}

/** Admin: takes someone out of a room, freeing their seat. Their messages stay. */
export async function removeParticipant(participantId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("panel_room_participants").delete().eq("id", participantId);
  if (error) throw error;
  await logAdminAction("panel_room.remove_participant", `panel_room_participants:${participantId}`);
}

export async function deletePanelMessage(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("panel_messages").delete().eq("id", id);
  if (error) throw error;
  await logAdminAction("panel_room.delete_message", `panel_messages:${id}`);
}

// ---------------------------------------------------------------- public

/** Public: the room this link opens, or null (wrong / replaced link). */
export async function getRoomByToken(eventId: string, token: string): Promise<PanelRoomRow | null> {
  if (!token || token.length < 16) return null;
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("panel_rooms")
    .select(ROOM_COLS)
    .eq("event_id", eventId)
    .eq("token", token)
    .maybeSingle();
  if (error) throw error;
  return data ? toRoom(data as RoomDbRow) : null;
}

export async function countParticipants(roomId: string): Promise<number> {
  const supabase = createServiceClient();
  const { count, error } = await supabase
    .from("panel_room_participants")
    .select("id", { count: "exact", head: true })
    .eq("room_id", roomId);
  if (error) throw error;
  return count ?? 0;
}

export async function publicRoomInfo(room: PanelRoomRow): Promise<PublicRoomInfo> {
  const count = await countParticipants(room.id);
  return {
    title: room.title,
    scope: room.scope,
    sessionLabel: room.sessionLabel,
    maxParticipants: room.maxParticipants,
    count,
    opensAt: room.opensAt,
    closesAt: room.closesAt,
    state: roomState(room),
    full: room.maxParticipants !== null && count >= room.maxParticipants,
    contactPhone: room.contactPhone,
    contactWhatsapp: room.contactWhatsapp,
  };
}

/** Public: the participant behind this browser key (and marks them as seen). */
export async function findParticipant(roomId: string, key: string): Promise<PanelParticipant | null> {
  if (!key || key.length < 16) return null;
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("panel_room_participants")
    .select("id, name, joined_at, last_seen_at")
    .eq("room_id", roomId)
    .eq("key_hash", hashKey(key))
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  // "Last seen" for the admin — refreshed at most once a minute, not on every poll.
  if (Date.now() - Date.parse(data.last_seen_at) > 60_000) {
    await supabase
      .from("panel_room_participants")
      .update({ last_seen_at: new Date().toISOString() })
      .eq("id", data.id)
      .then(
        () => undefined,
        () => undefined,
      );
  }
  return { id: data.id, name: data.name, joinedAt: data.joined_at, lastSeenAt: data.last_seen_at };
}

export type JoinStatus = "joined" | "already" | "full" | "not_open" | "closed" | "not_found";

/** Public: takes a seat if there is one (atomic, in SQL). */
export async function joinRoom(roomId: string, name: string, key: string): Promise<JoinStatus> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("join_panel_room", {
    p_room_id: roomId,
    p_name: name,
    p_key_hash: hashKey(key),
  });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as { status: JoinStatus } | undefined;
  return row?.status ?? "not_found";
}

export async function listRoomParticipants(roomId: string): Promise<Pick<PanelParticipant, "id" | "name">[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("panel_room_participants")
    .select("id, name")
    .eq("room_id", roomId)
    .order("joined_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

/** Public (participant already checked): messages, oldest first, last 300. */
export async function listRoomMessages(roomId: string): Promise<PanelMessage[]> {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("panel_messages")
    .select("id, name, message, created_at, participant_id")
    .eq("room_id", roomId)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) throw error;
  return (data ?? []).map(toMessage).reverse();
}

/** Public (participant already checked). */
export async function addRoomMessage(room: PanelRoomRow, participant: PanelParticipant, message: string) {
  const supabase = createServiceClient();
  const { error } = await supabase.from("panel_messages").insert({
    event_id: room.eventId,
    room_id: room.id,
    participant_id: participant.id,
    name: participant.name,
    message: message.slice(0, 2000),
  });
  if (error) throw error;
}
