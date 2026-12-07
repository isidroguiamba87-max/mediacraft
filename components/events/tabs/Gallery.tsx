import { getEventGallery } from "@/lib/bff";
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
 * ticket-gated materials (2026-10-10: admin-uploaded documents retired,
 * "todos os documentos virão da plataforma Pulse"). */
export async function Gallery({ eventId }: { eventId: string }) {
  const [items, { materials, locked }, { event }, moreUrl] = await Promise.all([
    getEventGallery(eventId),
    getEventMaterials(eventId),
    getEvent(eventId),
    getMorePhotosUrl(eventId),
  ]);
  const sectionOrder = eventMomentOrder(event?.sections ?? []);

  const grid = (
    <GalleryGrid
      items={items}
      sectionOrder={sectionOrder}
      layout="marquee"
      documentsSlot={
        // no documents at all → no "Documentos" button
        materials.length > 0 || locked ? (
          <Library eventId={eventId} initialMaterials={materials} initialLocked={locked} />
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
