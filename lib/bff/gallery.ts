import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getExternalAlbum } from "@/lib/gallery/external";
import { listGalleryLinks } from "@/lib/gallery/links";
import type { EventGalleryItem } from "./index";

export interface AllGalleryItem extends EventGalleryItem {
  eventId: string;
  isCover: boolean;
  addedAt: string;
}

/** Every published gallery item across ALL events — uploaded here plus the
 * albums linked from the other photo site (2026-12-04), newest first. */
export async function getAllGallery(): Promise<AllGalleryItem[]> {
  const [own, links] = await Promise.all([getOwnGallery(), listGalleryLinks()]);
  if (links.length === 0) return own;

  const linked = await Promise.all(
    links.map(async (link) => {
      const photos = await getExternalAlbum(link.albumSlug);
      const ownCover = own.some((i) => i.eventId === link.eventId && i.isCover);
      const coverId = link.coverPhotoId ?? photos[0]?.id;
      return photos.map((p) => ({
        ...p,
        eventId: link.eventId,
        isCover: !ownCover && p.id === coverId,
        addedAt: link.createdAt,
      }));
    }),
  );
  // stable sort: photos of one album keep the order they were taken in
  return [...own, ...linked.flat()].sort((a, b) => Date.parse(b.addedAt) - Date.parse(a.addedAt));
}

/** Every published gallery item across ALL events, for the general
 * /galeria page (2026-11-11) — same rows the per-event Gallery tab reads,
 * just not scoped to one event_id. Same graceful empty fallback. */
async function getOwnGallery(): Promise<AllGalleryItem[]> {
  if (!isSupabaseConfigured) return [];

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("gallery_media")
      // "*" so a database without the is_cover migration still works
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .order("sort_order", { ascending: true });

    if (error) throw error;

    return data.map((row) => ({
      id: row.id,
      eventId: row.event_id,
      type: row.type,
      storageUrl: row.storage_url,
      externalVideoUrl: row.external_video_url,
      caption: row.caption,
      dayOrSession: row.day_or_session,
      isCover: row.is_cover ?? false,
      addedAt: row.created_at,
    }));
  } catch {
    return [];
  }
}
