import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { EXTERNAL_BUCKET, EXTERNAL_KEY, EXTERNAL_URL } from "@/lib/gallery/external";

/** One file in a bucket: its path and size in bytes. */
type Sizes = Map<string, number>;

const GB = 1024 ** 3;
/** Plan size of each project. Supabase's Free plan has 1 GB of file storage;
 * set STORAGE_LIMIT_*_GB when a project moves to a bigger plan. */
const limit = (env: string | undefined) => (Number(env) > 0 ? Number(env) : 1) * GB;
export const SITE_LIMIT = limit(process.env.STORAGE_LIMIT_SITE_GB);
export const GALLERY_LIMIT = limit(process.env.STORAGE_LIMIT_GALLERY_GB);

/** Every file under `prefix`, walking the folders (the list API returns one
 * level at a time, 1000 entries per page). */
async function listAll(db: SupabaseClient, bucket: string, prefix = "", out: Sizes = new Map()): Promise<Sizes> {
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await db.storage.from(bucket).list(prefix, { limit: 1000, offset });
    if (error) throw error;
    for (const entry of data) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.id === null) await listAll(db, bucket, path, out);
      else out.set(path, Number(entry.metadata?.size ?? 0));
    }
    if (data.length < 1000) return out;
  }
}

/** The bucket path of a public Storage URL (null for other URLs). */
function pathOf(url: string | null | undefined, bucket: string): string | null {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const i = url?.indexOf(marker) ?? -1;
  return url && i >= 0 ? decodeURIComponent(url.slice(i + marker.length).split("?")[0]) : null;
}

export interface UsageRow {
  /** Our event id, or an album slug / label when no event matches. */
  key: string;
  label: string;
  bytes: number;
  files: number;
}

export interface ProjectUsage {
  used: number;
  limit: number;
  rows: UsageRow[];
  error: string | null;
}

function rows(groups: Map<string, { label: string; bytes: number; files: number }>): UsageRow[] {
  return [...groups].map(([key, g]) => ({ key, ...g })).sort((a, b) => b.bytes - a.bytes);
}

function add(groups: Map<string, { label: string; bytes: number; files: number }>, key: string, label: string, bytes: number) {
  const g = groups.get(key) ?? { label, bytes: 0, files: 0 };
  g.bytes += bytes;
  g.files += 1;
  groups.set(key, g);
}

/** This site's own Supabase: the "media" bucket, split by event (gallery
 * photos and videos, cover, logo, programme PDF); the rest as "Outros". */
export async function siteUsage(eventTitle: (id: string) => string): Promise<ProjectUsage> {
  try {
    const db = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
      auth: { persistSession: false },
    });
    const [files, gallery, overrides] = await Promise.all([
      listAll(db, "media"),
      db.from("gallery_media").select("event_id, storage_url"),
      db.from("event_overrides").select("*"),
    ]);
    const owner = new Map<string, string>();
    for (const row of gallery.data ?? []) {
      const p = pathOf(row.storage_url, "media");
      if (p) owner.set(p, row.event_id);
    }
    for (const row of overrides.data ?? []) {
      for (const url of [
        row.cover_image_url,
        row.logo_url,
        row.program_pdf_url,
        row.concept_note_url,
        row.concept_note_url_en,
        row.concept_note_url_fr,
        ...(Array.isArray(row.extra_documents) ? row.extra_documents.map((d: { url?: string }) => d?.url) : []),
      ]) {
        const p = pathOf(url, "media");
        if (p) owner.set(p, row.event_id);
      }
    }
    const groups = new Map<string, { label: string; bytes: number; files: number }>();
    let used = 0;
    for (const [path, size] of files) {
      used += size;
      const id = owner.get(path);
      if (id) add(groups, id, eventTitle(id), size);
      else if (path.startsWith("tmp/")) add(groups, "__tmp", "Envios a meio (temporários)", size);
      else add(groups, "__other", "Outros ficheiros (sem evento)", size);
    }
    return { used, limit: SITE_LIMIT, rows: rows(groups), error: null };
  } catch (err) {
    console.error("[storage] site usage failed", err);
    return { used: 0, limit: SITE_LIMIT, rows: [], error: "Não foi possível ler o espaço deste site." };
  }
}

/** The other photo site: the "album" bucket, split by album (photo and
 * thumbnail together), each album named after the event it is linked to. */
export async function galleryUsage(
  albumLabel: (slug: string) => string,
  albumKey: (slug: string) => string,
): Promise<ProjectUsage> {
  try {
    const db = createSupabaseClient(EXTERNAL_URL, EXTERNAL_KEY, { auth: { persistSession: false } });
    const [files, photos] = await Promise.all([
      listAll(db, EXTERNAL_BUCKET),
      (async () => {
        const all: { event_slug: string; path: string; thumb_path: string | null }[] = [];
        for (let from = 0; ; from += 1000) {
          const { data, error } = await db
            .from("album_photos")
            .select("event_slug, path, thumb_path")
            .range(from, from + 999);
          if (error) throw error;
          all.push(...data);
          if (data.length < 1000) return all;
        }
      })(),
    ]);
    const owner = new Map<string, string>();
    for (const p of photos) {
      owner.set(p.path, p.event_slug);
      if (p.thumb_path) owner.set(p.thumb_path, p.event_slug);
    }
    const groups = new Map<string, { label: string; bytes: number; files: number }>();
    let used = 0;
    for (const [path, size] of files) {
      used += size;
      const slug = owner.get(path) ?? path.split("/")[0];
      const known = owner.has(path);
      add(groups, known ? albumKey(slug) : "__other", known ? albumLabel(slug) : "Outros ficheiros (sem foto no álbum)", size);
    }
    return { used, limit: GALLERY_LIMIT, rows: rows(groups), error: null };
  } catch (err) {
    console.error("[storage] gallery usage failed", err);
    return { used: 0, limit: GALLERY_LIMIT, rows: [], error: "Não foi possível ler o espaço do site de fotos." };
  }
}
