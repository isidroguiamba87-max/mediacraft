import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** An event whose gallery comes from an album on the other photo site. */
export interface GalleryLink {
  eventId: string;
  albumSlug: string;
  coverPhotoId: string | null;
  createdAt: string;
}

/** Empty without Supabase, or before
 * supabase/migrations/2026-12-04_gallery_links.sql runs. */
export async function listGalleryLinks(): Promise<GalleryLink[]> {
  if (!isSupabaseConfigured) return [];
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("gallery_links")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data.map((row) => ({
      eventId: row.event_id,
      albumSlug: row.album_slug,
      coverPhotoId: row.cover_photo_id ?? null,
      createdAt: row.created_at,
    }));
  } catch {
    return [];
  }
}
