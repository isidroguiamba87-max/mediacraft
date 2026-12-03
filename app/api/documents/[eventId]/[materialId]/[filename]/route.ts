import { NextResponse } from "next/server";
import { getEventMaterials } from "@/lib/pulse/endpoints";
import { clientIp, rateLimit } from "@/lib/rate-limit";

// Pulse stores files under a random 64-character key with no extension, so
// a direct link downloads as an unopenable file. This route streams the
// file under its real name. Access is still Pulse's decision: the file is
// looked up in the list Pulse gives for this event (and ticket code).

const MEDIA_HOST = /^minio\.(dev\.)?pulse\.co\.mz$/;
// Only these open in the browser; anything else (e.g. HTML) could run
// scripts on our own domain, so it is always a download.
const INLINE_TYPES = new Set(["application/pdf", "image/png", "image/jpeg", "image/webp", "image/gif", "image/avif"]);

type Params = { eventId: string; materialId: string; filename: string };

export async function GET(req: Request, { params }: { params: Promise<Params> }) {
  const limited = rateLimit(`documents:${clientIp(req)}`, { limit: 120, windowMs: 10 * 60 * 1000 });
  if (!limited.ok) return NextResponse.json({ error: "too many requests" }, { status: 429 });

  const { eventId, materialId } = await params;
  if (!/^[a-z0-9]+$/i.test(eventId)) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const search = new URL(req.url).searchParams;
  const result = await getEventMaterials(eventId, { qrCode: search.get("qrCode") ?? undefined });
  if (result.locked) return NextResponse.json({ error: "locked" }, { status: 403 });

  const material = result.materials.find((m) => m.id === materialId);
  const source = material && URL.canParse(material.url) ? new URL(material.url) : null;
  if (!material || source?.protocol !== "https:" || !MEDIA_HOST.test(source.hostname)) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const file = await fetch(source, { cache: "no-store", redirect: "error" }).catch(() => null);
  if (!file?.ok || !file.body) {
    return NextResponse.json({ error: "file unavailable" }, { status: 502 });
  }

  const type = material.type === "image/jpg" ? "image/jpeg" : material.type || "application/octet-stream";
  const inline = INLINE_TYPES.has(type) && search.get("download") !== "1";
  const name = (material.originalName ?? "documento").replace(/^\d{10,}-/, "");
  const encodedName = encodeURIComponent(name).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16)}`,
  );
  const headers = new Headers({
    "Content-Type": type,
    "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodedName}`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  return new Response(file.body, { headers });
}
