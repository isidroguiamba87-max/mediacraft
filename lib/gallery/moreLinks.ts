import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * "Ver todas as fotos" (2026-12-07): the link to an event's full gallery on
 * another site (e.g. Pixieset). Null without Supabase, without a link, or
 * before supabase/migrations/2026-12-07_gallery_more_links.sql runs.
 */
export async function getMorePhotosUrl(eventId: string): Promise<string | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("gallery_more_links")
      .select("url")
      .eq("event_id", eventId)
      .maybeSingle();
    if (error) throw error;
    return safeUrl(data?.url);
  } catch {
    return null;
  }
}

/** Only real http(s) links, so nothing odd ever reaches an href. */
export function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
