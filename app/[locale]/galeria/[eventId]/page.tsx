import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Images } from "lucide-react";
import { Link } from "@/config/i18n";
import type { Locale } from "@/config/i18n";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/schema";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllGallery } from "@/lib/bff/gallery";
import { getEvent } from "@/lib/pulse/endpoints";
import { eventMomentOrder } from "@/lib/pulse/moments";
import { getMorePhotosUrl } from "@/lib/gallery/moreLinks";
import { SeeAllPhotos } from "@/components/gallery/SeeAllPhotos";
import { GalleryGrid } from "@/components/events/tabs/GalleryGrid";

interface AlbumPageProps {
  params: Promise<{ locale: string; eventId: string }>;
}

async function loadAlbum(eventId: string) {
  const [all, { event }, moreUrl] = await Promise.all([getAllGallery(), getEvent(eventId), getMorePhotosUrl(eventId)]);
  const items = all.filter((i) => i.eventId === eventId);
  return { items, event, moreUrl };
}

export async function generateMetadata({ params }: AlbumPageProps): Promise<Metadata> {
  const { locale, eventId } = await params;
  const { items, event } = await loadAlbum(eventId);
  const t = await getTranslations("galeria");
  const photos = items.filter((i) => i.type === "image" && i.storageUrl);
  const cover = items.find((i) => i.isCover && i.storageUrl) ?? photos[photos.length - 1] ?? null;
  return buildMetadata({
    locale: locale as Locale,
    path: `/galeria/${eventId}`,
    title: event ? `${t("title")} — ${event.title}` : t("title"),
    description: event ? t("photoCount", { count: photos.length }) : undefined,
    image: cover?.storageUrl ?? undefined,
  });
}

/**
 * One event's album (client 2026-11-20): the starred cover as the header,
 * then its photos under the same red dropdown as the gallery inside an
 * event (client 2026-12-02) — every moment in programme order, then videos.
 */
export default async function AlbumPage({ params }: AlbumPageProps) {
  const { locale, eventId } = await params;
  setRequestLocale(locale);
  const { items, event, moreUrl } = await loadAlbum(eventId);
  if (items.length === 0 && !moreUrl) notFound();

  const t = await getTranslations("galeria");
  const photos = items.filter((i) => i.type === "image" && i.storageUrl);
  const cover = items.find((i) => i.isCover && i.storageUrl) ?? photos[photos.length - 1] ?? null;

  const sectionOrder = eventMomentOrder(event?.sections ?? []);

  return (
    <div className="font-body">
      <JsonLd
        data={breadcrumbSchema(locale as Locale, [
          { name: t("title"), path: "/#galeria" },
          { name: event?.title ?? t("title"), path: `/galeria/${eventId}` },
        ])}
      />
      {/* Floats over the whole album, phone and desktop (client 2026-12-04);
          starts where it always sat, at the top left of the cover */}
      <div className="pointer-events-none fixed inset-x-0 top-[calc(5rem+1.5rem)] z-30">
        <div className="mx-auto max-w-container px-6 lg:px-10">
          <Link
            href="/#galeria"
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-bold text-brand-navy shadow-[0_4px_14px_rgba(0,27,50,0.35)] ring-1 ring-brand-navy/15 transition-colors hover:bg-brand-red hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
          >
            <ArrowLeft aria-hidden size={15} strokeWidth={2.6} />
            {t("back")}
          </Link>
        </div>
      </div>
      <section className="relative isolate overflow-hidden bg-brand-navy text-white">
        {cover?.storageUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- Supabase Storage image
          <img src={cover.storageUrl} alt="" aria-hidden className="absolute inset-0 -z-10 h-full w-full object-cover" />
        )}
        <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-navy via-brand-navy/70 to-brand-navy/30" />
        <div className="mx-auto max-w-container px-6 pt-8 pb-8 sm:pt-10 sm:pb-12 lg:px-10">
          <h1 className="mt-[4.75rem] max-w-4xl text-white sm:mt-[6.25rem]">
            <span className="block text-3xl leading-tight font-bold uppercase sm:text-5xl">{event?.title ?? t("title")}</span>
          </h1>
          <p className="mt-3 inline-flex items-center gap-2 text-sm text-white/85 sm:text-base">
            <Images aria-hidden className="h-4 w-4" />
            {t("photoCount", { count: photos.length })}
          </p>
          {moreUrl && (
            <div className="mt-5">
              <SeeAllPhotos url={moreUrl} />
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-container px-6 py-8 sm:py-12 lg:px-10">
        <GalleryGrid items={items} sectionOrder={sectionOrder} />
        {moreUrl && items.length > 0 && (
          <div className="mt-10 flex justify-center">
            <SeeAllPhotos url={moreUrl} />
          </div>
        )}
      </div>
    </div>
  );
}
