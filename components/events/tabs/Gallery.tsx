import { getEventGallery, getEventOverride } from "@/lib/bff";
import { getEvent, getEventMaterials } from "@/lib/pulse/endpoints";
import { eventMomentOrder } from "@/lib/pulse/moments";
import { getMorePhotosUrl } from "@/lib/gallery/moreLinks";
import { SeeAllPhotos } from "@/components/gallery/SeeAllPhotos";
import { GalleryGrid } from "./GalleryGrid";
import { Library } from "./Library";

/** Real gallery (2026-10-01) — reads published images/videos for this
 * event from the admin panel's Supabase tables (see lib/supabase/gallery.ts
 * for the admin CRUD).
 *
 * "Documentos" (2026-10-09) is a third category alongside Fotos/Vídeos,
 * part of the Gallery's own top switcher — shows Library, i.e. Pulse's
 * ticket-gated materials, plus the documents the admin uploads in
 * "Visual do Evento" (back on 2026-12-22, next to Pulse's). */
export async function Gallery({ eventId }: { eventId: string }) {
  const [items, { materials, locked }, { event }, moreUrl, override] = await Promise.all([
    getEventGallery(eventId),
    getEventMaterials(eventId),
    getEvent(eventId),
    getMorePhotosUrl(eventId),
    getEventOverride(eventId),
  ]);
  const extraDocuments = override?.extraDocuments ?? [];
  const sectionOrder = eventMomentOrder(event?.sections ?? []);

  // No photos yet: the section is "Documentos" — just the list.
  if (items.length === 0 && (materials.length > 0 || locked || extraDocuments.length > 0)) {
    return (
      <Library eventId={eventId} initialMaterials={materials} initialLocked={locked} extraDocuments={extraDocuments} />
    );
  }

  const grid = (
    <GalleryGrid
      items={items}
      sectionOrder={sectionOrder}
      layout="marquee"
      documentsSlot={
        // no documents at all → no "Documentos" button
        materials.length > 0 || locked || extraDocuments.length > 0 ? (
          <Library
            eventId={eventId}
            initialMaterials={materials}
            initialLocked={locked}
            extraDocuments={extraDocuments}
          />
        ) : undefined
      }
    />
  );
  if (!moreUrl) return grid;
  return (
    <>
      {grid}
      <div className="mt-8 flex justify-center">
        <SeeAllPhotos url={moreUrl} />
      </div>
    </>
  );
}
