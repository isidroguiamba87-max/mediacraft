import type { EventGalleryItem } from "@/lib/bff";

// The client's other photo site (fotos.mediacraft.co.mz) keeps its albums in
// its own Supabase project. We only read it, with that project's publishable
// key — public by design, the site itself sends it to every visitor — and the
// photos stay there: nothing is copied into our Storage.
/** Cache tag of every read from the other site — cleared right after an upload. */
export const EXTERNAL_GALLERY_TAG = "external-gallery";

export const EXTERNAL_URL = process.env.EXTERNAL_GALLERY_URL ?? "https://jqrgwtsnpnxtldncpnby.supabase.co";
export const EXTERNAL_KEY = process.env.EXTERNAL_GALLERY_KEY ?? "sb_publishable_Vd_d9B8peUGSiOJLorxgpg_LnIEUa66";
export const EXTERNAL_BUCKET = "album";
const PAGE = 1000; // PostgREST's own cap per request
const MAX_PAGES = 5;

/** The other site keeps its programme in code, so only the moments' ids are
 * in the database. Ids not listed here show as a readable version of the id. */
const MOMENT_NAMES: Record<string, string> = {
  "elevate-breakfast": "ELEVATE – Pyne Women's Leadership Breakfast",
  "welcome-mixer": "Pyne Welcome Mixer & Red Carpet Reception",
  gala: "6.ª Gala Pyne Awards Africa 2026",
  "cc-abertura": "Cerimónia de Abertura",
};

export interface ExternalAlbum {
  slug: string;
  name: string;
  photoCount: number;
}

interface PhotoRow {
  id: string;
  path: string;
  thumb_path: string | null;
  event_id: string | null;
}

/** GET on the other project's REST API; refreshed every 5 minutes. */
async function read<T>(query: string): Promise<T> {
  const res = await fetch(`${EXTERNAL_URL}/rest/v1/${query}`, {
    headers: { apikey: EXTERNAL_KEY },
    next: { revalidate: 300, tags: [EXTERNAL_GALLERY_TAG] },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`external gallery ${res.status}`);
  return res.json() as Promise<T>;
}

const publicUrl = (path: string) =>
  `${EXTERNAL_URL}/storage/v1/object/public/${EXTERNAL_BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;

function momentName(id: string | null): string | null {
  if (!id) return null;
  if (MOMENT_NAMES[id]) return MOMENT_NAMES[id];
  const words = id.replace(/^[a-z]{2}-/, "").replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Every album on the other site, for the admin to choose from. */
export async function listExternalAlbums(): Promise<ExternalAlbum[]> {
  const [events, counts] = await Promise.all([
    read<{ slug: string; name: string }[]>("events?select=slug,name&active=eq.true&order=sort_order.desc"),
    read<{ event_slug: string; n: number }[]>("album_counts?select=event_slug,n"),
  ]);
  return events.map((e) => ({
    slug: e.slug,
    name: e.name,
    photoCount: counts.filter((c) => c.event_slug === e.slug).reduce((sum, c) => sum + c.n, 0),
  }));
}

/** One album's visible photos, in the order they were taken. Empty when the
 * other site can't be reached — its problem must never break our pages. */
export async function getExternalAlbum(slug: string): Promise<EventGalleryItem[]> {
  try {
    const rows: PhotoRow[] = [];
    for (let page = 0; page < MAX_PAGES; page++) {
      const batch = await read<PhotoRow[]>(
        `album_photos?select=id,path,thumb_path,event_id&hidden=eq.false&event_slug=eq.${encodeURIComponent(slug)}` +
          `&order=taken_at.asc.nullslast,id.asc&limit=${PAGE}&offset=${page * PAGE}`,
      );
      rows.push(...batch);
      if (batch.length < PAGE) break;
    }
    return rows.map((r) => ({
      id: r.id,
      type: "image" as const,
      storageUrl: publicUrl(r.path),
      thumbUrl: r.thumb_path ? publicUrl(r.thumb_path) : null,
      externalVideoUrl: null,
      caption: null,
      dayOrSession: momentName(r.event_id),
    }));
  } catch (err) {
    console.error("[gallery] external album unavailable:", err);
    return [];
  }
}
