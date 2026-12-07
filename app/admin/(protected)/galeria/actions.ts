"use server";

import { createClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/supabase/auditLog";
import { listExternalAlbums } from "@/lib/gallery/external";
import { uploadToExternalAlbum } from "@/lib/gallery/externalUpload";
import { EXTERNAL_GALLERY_TAG } from "@/lib/gallery/external";
import { listGalleryLinks } from "@/lib/gallery/links";
import { safeUrl } from "@/lib/gallery/moreLinks";
import { revalidatePath, updateTag } from "next/cache";
import {
  addGalleryImage,
  addGalleryVideo,
  deleteGalleryItem,
  setGalleryCover,
  updateGalleryItem,
} from "@/lib/supabase/gallery";

export async function uploadImagesAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const caption = String(formData.get("caption") ?? "");
  const dayOrSession = String(formData.get("dayOrSession") ?? "");
  // Already uploaded straight to Storage client-side (see
  // lib/supabase/clientUpload.ts) — this receives the temp paths, never
  // the file bytes, or a real photo would 413 against Vercel's own
  // Function body cap regardless of next.config.ts's bodySizeLimit.
  const tempPaths = formData.getAll("files").filter((v): v is string => typeof v === "string" && v.length > 0);

  if (!eventId) throw new Error("Escolhe o evento.");
  if (tempPaths.length === 0) throw new Error("Escolhe pelo menos uma imagem.");

  // "album" = into the photo site's album linked to this event (2026-12-07)
  if (formData.get("destination") === "album") {
    const link = (await listGalleryLinks()).find((l) => l.eventId === eventId);
    if (!link) {
      return { uploaded: 0, failed: 0, skipped: 0, error: "Este evento não está ligado a um álbum do site de fotos." };
    }
    const names = formData.getAll("fileNames").map(String);
    const supabase = await createClient();
    let done = 0;
    let skipped = 0;
    let failedAlbum = 0;
    for (const [i, tempPath] of tempPaths.entries()) {
      try {
        const { data: blob, error } = await supabase.storage.from("media").download(tempPath);
        if (error || !blob) throw error ?? new Error("temp file missing");
        if (await uploadToExternalAlbum(blob, names[i] || "foto.jpg", link.albumSlug)) done++;
        else skipped++;
      } catch (err) {
        failedAlbum++;
        console.error("album upload failed", err);
      } finally {
        await supabase.storage.from("media").remove([tempPath]);
      }
    }
    if (done > 0) await logAdminAction("upload", "album", { eventId, album: link.albumSlug, count: done });
    updateTag(EXTERNAL_GALLERY_TAG);
    revalidatePath("/admin/galeria");
    revalidatePath("/", "layout");
    return { uploaded: done, failed: failedAlbum, skipped, error: null };
  }

  // One at a time so a single bad file doesn't take the rest down with it.
  let failed = 0;
  for (const tempPath of tempPaths) {
    try {
      await addGalleryImage({ eventId, caption, dayOrSession, tempPath });
    } catch (err) {
      failed++;
      console.error("gallery upload failed", err);
    }
  }

  revalidatePath("/admin/galeria");
  return { uploaded: tempPaths.length - failed, failed, skipped: 0, error: null };
}

export async function addVideoAction(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const caption = String(formData.get("caption") ?? "");
  const dayOrSession = String(formData.get("dayOrSession") ?? "");
  const externalVideoUrl = String(formData.get("externalVideoUrl") ?? "").trim();
  const tempPathValue = formData.get("file");
  const tempPath = typeof tempPathValue === "string" && tempPathValue.length > 0 ? tempPathValue : null;

  if (!eventId) throw new Error("Escolhe o evento.");
  if (!externalVideoUrl && !tempPath) {
    throw new Error("Dá um link do vídeo ou carrega um ficheiro.");
  }

  await addGalleryVideo({ eventId, caption, dayOrSession, externalVideoUrl: externalVideoUrl || null, tempPath });
  revalidatePath("/admin/galeria");
}

export async function updateGalleryItemAction(id: string, formData: FormData) {
  await updateGalleryItem(id, {
    caption: String(formData.get("caption") ?? ""),
    dayOrSession: String(formData.get("dayOrSession") ?? ""),
    sortOrder: Number(formData.get("sortOrder") ?? 0),
    published: formData.get("published") === "on",
  });
  revalidatePath("/admin/galeria");
}

export async function setGalleryCoverAction(id: string, eventId: string) {
  try {
    await setGalleryCover(id, eventId);
  } catch (err) {
    const msg = typeof err === "object" && err && "message" in err ? String(err.message) : "";
    if (/is_cover/.test(msg)) {
      return {
        error:
          "Falta correr a migração supabase/migrations/2026-11-20_gallery_album_cover.sql no Supabase (SQL Editor).",
      };
    }
    throw err;
  }
  revalidatePath("/admin/galeria");
  revalidatePath("/", "layout");
  return { error: null };
}

export async function deleteGalleryItemAction(id: string) {
  await deleteGalleryItem(id);
  revalidatePath("/admin/galeria");
}

/** Plain error text for the admin; names the migration when it's missing. */
function linkError(error: { code?: string; message: string } | null): { error: string | null } {
  if (!error) {
    revalidatePath("/admin/galeria");
    revalidatePath("/", "layout");
    return { error: null };
  }
  console.error("gallery link failed", error);
  return {
    error: /gallery_links/.test(error.message) && /PGRST205|42P01/.test(error.code ?? "")
      ? "Falta correr a migração supabase/migrations/2026-12-04_gallery_links.sql no Supabase (SQL Editor)."
      : "Não foi possível guardar.",
  };
}

export async function linkGalleryAction(eventId: string, albumSlug: string) {
  const albums = await listExternalAlbums().catch(() => []);
  if (!eventId || !albums.some((a) => a.slug === albumSlug)) return { error: "Escolhe o evento e o álbum." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("gallery_links")
    .upsert({ event_id: eventId, album_slug: albumSlug, cover_photo_id: null });
  if (!error) await logAdminAction("link", "gallery", { eventId, albumSlug });
  return linkError(error);
}

export async function setLinkedCoverAction(eventId: string, photoId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("gallery_links").update({ cover_photo_id: photoId }).eq("event_id", eventId);
  return linkError(error);
}

export async function unlinkGalleryAction(eventId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("gallery_links").delete().eq("event_id", eventId);
  if (!error) await logAdminAction("unlink", "gallery", { eventId });
  return linkError(error);
}

/** "Ver todas as fotos": saves (or, when empty, removes) the event's link to
 * its full gallery on another site. */
export async function setMorePhotosLinkAction(eventId: string, url: string): Promise<{ error: string | null }> {
  if (!eventId) return { error: "Escolhe o evento." };
  const supabase = await createClient();
  const value = url.trim();
  if (value && !safeUrl(value)) return { error: "O link tem de começar por https://" };
  const { error } = value
    ? await supabase
        .from("gallery_more_links")
        .upsert({ event_id: eventId, url: safeUrl(value), updated_at: new Date().toISOString() })
    : await supabase.from("gallery_more_links").delete().eq("event_id", eventId);
  if (error) {
    console.error("more photos link failed", error);
    return {
      error: /PGRST205|42P01/.test(error.code ?? "")
        ? "Falta correr a migração supabase/migrations/2026-12-07_gallery_more_links.sql no Supabase (SQL Editor)."
        : "Não foi possível guardar.",
    };
  }
  await logAdminAction(value ? "link" : "unlink", "gallery-more", { eventId });
  revalidatePath("/admin/galeria");
  revalidatePath("/", "layout");
  return { error: null };
}
