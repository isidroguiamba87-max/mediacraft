import Link from "next/link";
import { ArrowLeft, Images } from "lucide-react";
import { listGallery } from "@/lib/supabase/gallery";
import { getEvent, getPublicEvents } from "@/lib/pulse/endpoints";
import { eventMomentGroups } from "@/lib/pulse/moments";
import { UploadForms } from "@/components/admin/gallery/UploadForms";
import { LinkedGalleries } from "@/components/admin/gallery/LinkedGalleries";
import { getExternalAlbum, listExternalAlbums } from "@/lib/gallery/external";
import { listGalleryLinks } from "@/lib/gallery/links";
import { canUploadToExternal } from "@/lib/gallery/externalUpload";
import { MorePhotosLink } from "@/components/admin/gallery/MorePhotosLink";
import { getMorePhotosUrl } from "@/lib/gallery/moreLinks";
import { GalleryItemCard } from "@/components/admin/gallery/GalleryItemCard";

/**
 * First the list of events (= albums); choosing one (?evento=…) opens only
 * that event's photos (client 2026-12-04: "cada evento com as suas fotos").
 */
export default async function AdminGalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ evento?: string | string[] }>;
}) {
  const { evento } = await searchParams;
  const [items, { events }, links, albums] = await Promise.all([
    listGallery(),
    getPublicEvents({ status: "all" }),
    listGalleryLinks(),
    listExternalAlbums().catch(() => []),
  ]);
  const eventTitle = new Map(events.map((e) => [e.id, e.title]));
  // Every moment (session) of each event's Pulse programme, by day — offered
  // as the photo's "Momento"; the public galleries use the same names.
  const details = await Promise.all(events.map((e) => getEvent(e.id)));
  const uploadEvents = events.map((e, i) => ({
    id: e.id,
    title: e.title,
    moments: eventMomentGroups(details[i].event?.sections ?? []),
  }));

  const linked = await Promise.all(
    links.map(async (l) => ({
      eventId: l.eventId,
      eventTitle: eventTitle.get(l.eventId) ?? l.eventId,
      albumName: albums.find((a) => a.slug === l.albumSlug)?.name ?? l.albumSlug,
      coverPhotoId: l.coverPhotoId,
      photos: (await getExternalAlbum(l.albumSlug)).map((p) => ({ id: p.id, url: p.thumbUrl ?? p.storageUrl ?? "" })),
    })),
  );

  // Every event of the site, plus any that only exists through its photos.
  const albumIds = [...new Set([...events.map((e) => e.id), ...items.map((i) => i.eventId), ...links.map((l) => l.eventId)])];
  const selected = albumIds.find((id) => id === evento);

  if (selected) {
    const albumItems = items.filter((i) => i.eventId === selected);
    const selectedLinks = linked.filter((l) => l.eventId === selected);
    const moments = uploadEvents.find((e) => e.id === selected)?.moments ?? [];
    const title = eventTitle.get(selected) ?? selected;
    const hasCover = albumItems.some((i) => i.isCover);
    const moreUrl = await getMorePhotosUrl(selected);
    return (
      <div key={selected}>
        <Link
          href="/admin/galeria"
          className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-4 py-2 text-sm font-medium text-brand-navy transition-colors hover:border-brand-red hover:text-brand-red"
        >
          <ArrowLeft aria-hidden size={15} />
          Todos os eventos
        </Link>
        <h1 className="mt-5 font-display text-2xl text-brand-navy">{title}</h1>
        <p className="mt-1 text-sm text-slate">
          A foto com a ⭐ é a capa do álbum. As fotos ficam organizadas pelo campo &ldquo;Momento&rdquo;.
        </p>

        <div className="mt-6">
          <UploadForms
            events={uploadEvents}
            eventId={uploadEvents.some((e) => e.id === selected) ? selected : ""}
            album={
              selectedLinks[0] ? { name: selectedLinks[0].albumName, canUpload: canUploadToExternal } : undefined
            }
          />
        </div>

        <div className="mt-6">
          <MorePhotosLink eventId={selected} initialUrl={moreUrl} />
        </div>

        {selectedLinks.length > 0 && (
          <div className="mt-6">
            <LinkedGalleries view="event" events={[]} albums={albums} linked={selectedLinks} />
          </div>
        )}

        {albumItems.length > 0 ? (
          <>
            <p className="mt-8 text-xs text-slate">
              {albumItems.length} {albumItems.length === 1 ? "item" : "itens"}
              {hasCover || selectedLinks.length > 0
                ? ""
                : " · sem capa escolhida (usa a 1.ª foto) — carrega na ⭐ de uma foto"}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {albumItems.map((item) => (
                <GalleryItemCard key={item.id} item={item} eventTitle={title} moments={moments} />
              ))}
            </div>
          </>
        ) : (
          selectedLinks.length === 0 && (
            <p className="mt-8 rounded-brand border border-dashed border-line bg-paper px-6 py-16 text-center text-sm text-slate">
              Este evento ainda não tem fotos.
            </p>
          )
        )}
      </div>
    );
  }

  const cards = albumIds.map((id) => {
    const own = items.filter((i) => i.eventId === id);
    const ownPhotos = own.filter((i) => i.type === "image" && i.storageUrl);
    const link = linked.find((l) => l.eventId === id);
    const linkedCover = link && (link.photos.find((p) => p.id === link.coverPhotoId) ?? link.photos[0]);
    return {
      id,
      title: eventTitle.get(id) ?? id,
      count: own.length + (link?.photos.length ?? 0),
      coverUrl:
        own.find((i) => i.isCover)?.storageUrl ?? linkedCover?.url ?? ownPhotos[ownPhotos.length - 1]?.storageUrl ?? null,
    };
  });

  return (
    <div>
      <h1 className="font-display text-2xl text-brand-navy">Galeria</h1>
      <p className="mt-1 text-sm text-slate">Escolhe um evento para ver, juntar ou mudar as fotos dele.</p>

      {cards.length === 0 ? (
        <p className="mt-6 rounded-brand border border-dashed border-line bg-paper px-6 py-16 text-center text-sm text-slate">
          Ainda não há eventos.
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/galeria?evento=${encodeURIComponent(c.id)}`}
                className="group block overflow-hidden rounded-brand border border-line bg-paper transition-colors hover:border-brand-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
              >
                <span className="grid aspect-[16/10] place-items-center overflow-hidden bg-paper-2 text-slate">
                  {c.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage image
                    <img
                      src={c.coverUrl}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <Images aria-hidden size={32} />
                  )}
                </span>
                <span className="block p-4">
                  <span className="block font-medium text-brand-navy group-hover:text-brand-red">{c.title}</span>
                  <span className="mt-1 block text-xs text-slate">
                    {c.count === 0 ? "Sem fotos" : `${c.count} ${c.count === 1 ? "item" : "itens"}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8">
        <LinkedGalleries
          view="form"
          events={events.map((e) => ({ id: e.id, title: e.title }))}
          albums={albums}
          linked={linked}
        />
      </div>
    </div>
  );
}
