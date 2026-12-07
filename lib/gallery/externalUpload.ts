import { createHash } from "node:crypto";
import sharp from "sharp";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { MAX_IMAGE_BYTES } from "@/lib/uploadValidation";
import { EXTERNAL_BUCKET, EXTERNAL_URL } from "./external";

/** Writing to the other photo site needs its secret key (server only, set in
 * .env.local / Vercel). Without it this option just isn't offered. */
export const canUploadToExternal = Boolean(process.env.EXTERNAL_GALLERY_SECRET_KEY);

const FULL_EDGE = 1600; // same sizes the other site's own uploader makes
const THUMB_EDGE = 480;

function client() {
  return createSupabaseClient(EXTERNAL_URL, process.env.EXTERNAL_GALLERY_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** "2026:09:24 18:41:36" from the photo's EXIF (DateTimeOriginal comes first
 * in camera files), read as Maputo time. */
function takenAt(exif: Buffer | undefined): Date | null {
  const m = exif?.toString("latin1").match(/(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+02:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Day N of the album's event the photo was taken on (1 when unknown). */
function dayOf(taken: Date | null, start: string | null, end: string | null): number {
  if (!taken || !start) return 1;
  const ms = 24 * 60 * 60 * 1000;
  const day = Math.floor((Date.parse(taken.toISOString().slice(0, 10)) - Date.parse(start)) / ms) + 1;
  const last = end ? Math.floor((Date.parse(end) - Date.parse(start)) / ms) + 1 : day;
  return Math.min(Math.max(day, 1), Math.max(last, 1));
}

/**
 * Puts one photo in an album of the other site, the way its own uploader
 * does: WebP at 1600px + a 480px thumbnail in the "album" bucket, then a row
 * in album_photos. The same file twice (same name and bytes) is skipped.
 * Returns false for a duplicate.
 */
export async function uploadToExternalAlbum(file: Blob, fileName: string, albumSlug: string): Promise<boolean> {
  if (!canUploadToExternal) throw new Error("Falta a chave do site de fotos.");
  if (file.size === 0 || file.size > MAX_IMAGE_BYTES) throw new Error("Imagem vazia ou maior que 25MB.");

  const input = Buffer.from(await file.arrayBuffer());
  const image = sharp(input, { failOn: "error" });
  const meta = await image.metadata().catch(() => null);
  if (!meta?.format) throw new Error("O ficheiro não é uma imagem válida.");

  const db = client();
  const hash = createHash("sha256").update(input).digest("hex").slice(0, 10);
  const name = `${fileName}__${hash}`;
  const { data: dup } = await db.from("album_photos").select("id").eq("file_name", name).maybeSingle();
  if (dup) return false;

  const { data: event } = await db.from("events").select("start_date,end_date").eq("slug", albumSlug).maybeSingle();
  const taken = takenAt(meta.exif);
  const day = dayOf(taken, event?.start_date ?? null, event?.end_date ?? null);

  const rotated = image.rotate();
  const full = await rotated
    .clone()
    .resize({ width: FULL_EDGE, height: FULL_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer({ resolveWithObject: true });
  const thumb = await rotated
    .clone()
    .resize({ width: THUMB_EDGE, height: THUMB_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 75 })
    .toBuffer();
  const { dominant } = await sharp(thumb).stats();
  const color = `#${[dominant.r, dominant.g, dominant.b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

  const base = fileName.replace(/\.[^.]+$/, "").replace(/[^a-z0-9_-]+/gi, "-").toLowerCase() || "foto";
  const folder = `${albumSlug}/${day}`;
  const path = `${folder}/${base}-${hash}.webp`;
  const thumbPath = `${folder}/thumbs/${base}-${hash}.webp`;
  const options = { contentType: "image/webp", cacheControl: "31536000", upsert: true };

  const up1 = await db.storage.from(EXTERNAL_BUCKET).upload(path, full.data, options);
  if (up1.error) throw up1.error;
  const up2 = await db.storage.from(EXTERNAL_BUCKET).upload(thumbPath, thumb, options);
  if (up2.error) throw up2.error;

  const { error } = await db.from("album_photos").insert({
    event_slug: albumSlug,
    file_name: name,
    taken_at: taken?.toISOString() ?? null,
    day,
    event_id: null,
    path,
    thumb_path: thumbPath,
    width: full.info.width,
    height: full.info.height,
    color,
    bytes: full.data.length,
  });
  if (error && error.code !== "23505") throw error;
  return true;
}
