"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, FileText, Play } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { GalleryMarquee } from "./GalleryMarquee";
import { PhotoDownload } from "./PhotoDownload";
import { PillDropdown } from "@/components/ui/PillDropdown";
import { cn, youtubeEmbedUrl, youtubeThumbnailUrl } from "@/lib/utils";
import type { EventGalleryItem } from "@/lib/bff";

/** Mosaic rhythm from the gallery mock-up, on a 4-column track
 * (2fr 1fr 2.2fr 2fr) with dense auto-placement. Eight tiles fill exactly
 * three rows, so the pattern repeats cleanly for any gallery length:
 *   row 1: tall · small · wide (2 cols)
 *   row 2: (tall) · tall · small · tall
 *   row 3: small · (tall) · small · (tall)
 * Below lg it's a plain 2-column grid. */
const SPANS = [
  "lg:row-span-2",
  "",
  "lg:col-span-2",
  "lg:row-span-2",
  "",
  "lg:row-span-2",
  "",
  "",
];

/** The strip renders every photo twice, so a big linked album is cut to
 * this many tiles; the open photo still steps through all of them. */
const MARQUEE_MAX = 80;

const ALL = "";
const VIDEOS = "__videos";
const DOCUMENTS = "__documents";

export function GalleryGrid({
  items,
  documentsSlot,
  leading,
  sectionOrder,
  layout = "mosaic",
}: {
  items: EventGalleryItem[];
  documentsSlot?: React.ReactNode;
  /** Extra filter(s) rendered before the section dropdown — the general
   * /galeria page puts its "evento" dropdown here. */
  leading?: React.ReactNode;
  /** Section names in the order the event defines them (its Pulse agenda
   * sections); tags not in the list follow, in first-seen order. */
  sectionOrder?: string[];
  /** "marquee" = the slow sideways strip used inside events (2026-11-29);
   * "mosaic" = the stacked grid (home Galeria). */
  layout?: "mosaic" | "marquee";
}) {
  const t = useTranslations("eventTabs");
  const photos = items.filter((i) => i.type === "image");
  const videos = items.filter((i) => i.type === "video");
  // One red dropdown drives the whole gallery: "Todos os dias" (every
  // photo), one entry per day/session tag the admin set on photos, then
  // Vídeos. Documentos has its own button beside it (client 2026-12-02), so
  // it isn't missed inside the list.
  const tagged = [...new Set(photos.map((p) => p.dayOrSession?.trim()).filter((g): g is string => !!g))];
  const groups = sectionOrder
    ? [...sectionOrder.filter((g) => tagged.includes(g)), ...tagged.filter((g) => !sectionOrder.includes(g))]
    : tagged;
  const [filter, setFilter] = useState<string>(
    photos.length > 0 || (videos.length === 0 && !documentsSlot) ? ALL : videos.length > 0 ? VIDEOS : DOCUMENTS,
  );
  const tab: "photos" | "videos" | "documents" =
    filter === VIDEOS ? "videos" : filter === DOCUMENTS ? "documents" : "photos";
  const shownPhotos =
    filter === ALL || tab !== "photos" ? photos : photos.filter((p) => p.dayOrSession?.trim() === filter);
  const filterOptions = [
    { value: ALL, label: t("galleryAllDays") },
    ...groups.map((g) => ({ value: g, label: g })),
    ...(videos.length > 0 ? [{ value: VIDEOS, label: t("galleryVideos") }] : []),
  ];
  const [openVideo, setOpenVideo] = useState<EventGalleryItem | null>(null);
  const [openPhotoIndex, setOpenPhotoIndex] = useState<number | null>(null);
  const openPhoto = openPhotoIndex !== null ? shownPhotos[openPhotoIndex] : null;
  const touchStartXRef = useRef<number | null>(null);

  function showPrevPhoto() {
    setOpenPhotoIndex((i) => (i === null ? null : (i - 1 + shownPhotos.length) % shownPhotos.length));
  }
  function showNextPhoto() {
    setOpenPhotoIndex((i) => (i === null ? null : (i + 1) % shownPhotos.length));
  }
  function handlePhotoTouchStart(e: React.TouchEvent) {
    touchStartXRef.current = e.touches[0].clientX;
  }
  function handlePhotoTouchEnd(e: React.TouchEvent) {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX === null) return;
    const deltaX = e.changedTouches[0].clientX - startX;
    if (Math.abs(deltaX) < 40) return;
    if (deltaX > 0) showPrevPhoto();
    else showNextPhoto();
  }

  useEffect(() => {
    if (openPhotoIndex === null || shownPhotos.length <= 1) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") showPrevPhoto();
      if (e.key === "ArrowRight") showNextPhoto();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openPhotoIndex]);

  return (
    <div>
      {(filterOptions.length > 1 || leading || documentsSlot) && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          {leading}
          {filterOptions.length > 1 && (
          <PillDropdown
            ariaLabel={t("galleryFilter")}
            align="left"
            size="md"
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setOpenPhotoIndex(null);
            }}
            options={filterOptions}
          />
          )}
          {documentsSlot && (
            <button
              type="button"
              aria-pressed={tab === "documents"}
              onClick={() => {
                setFilter(tab === "documents" && items.length > 0 ? ALL : DOCUMENTS);
                setOpenPhotoIndex(null);
              }}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border-2 border-brand-red px-4 py-1 font-body text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red",
                tab === "documents"
                  ? "bg-brand-red text-[color:var(--accent-ink,#fff)]"
                  : "bg-white text-brand-navy hover:bg-brand-red hover:text-[color:var(--accent-ink,#fff)]",
              )}
            >
              <FileText aria-hidden className="h-4 w-4" strokeWidth={2.4} />
              {t("galleryDocuments")}
            </button>
          )}
        </div>
      )}

      {tab === "documents" ? (
        documentsSlot
      ) : tab === "photos" ? (
        shownPhotos.length === 0 ? (
          <p className="text-sm text-slate">{t("galleryEmpty")}</p>
        ) : layout === "marquee" ? (
          <GalleryMarquee photos={shownPhotos.slice(0, MARQUEE_MAX)} onOpen={setOpenPhotoIndex} slow={openPhotoIndex !== null} />
        ) : (
          <div className="grid auto-rows-[150px] grid-cols-2 gap-3 sm:auto-rows-[190px] sm:gap-4 lg:grid-flow-row-dense lg:auto-rows-[165px] lg:grid-cols-[2fr_1fr_2.2fr_2fr] xl:auto-rows-[180px]">
            {shownPhotos.map((item, i) => {
              const span = SPANS[i % SPANS.length];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOpenPhotoIndex(i)}
                  className={`group relative overflow-hidden rounded-[1.25rem] bg-brand-navy text-left ${span}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- Supabase Storage image */}
                  <img
                    src={item.storageUrl ?? ""}
                    srcSet={item.thumbUrl ? `${item.thumbUrl} 480w, ${item.storageUrl} 1600w` : undefined}
                    sizes={item.thumbUrl ? "(min-width: 1024px) 30vw, 50vw" : undefined}
                    loading={i < 8 ? "eager" : "lazy"}
                    alt={item.caption ?? ""}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  {(item.caption || item.dayOrSession) && (
                    <>
                      <span
                        aria-hidden
                        className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      />
                      <span className="absolute bottom-2 left-2 flex items-center gap-1.5 font-mono text-[10px] text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <span className="h-1 w-1 rounded-full bg-brand-red" />
                        {item.caption || item.dayOrSession}
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        )
      ) : videos.length === 0 ? (
        <p className="text-sm text-slate">{t("galleryEmpty")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {videos.map((item) => {
            const thumbUrl = item.externalVideoUrl ? youtubeThumbnailUrl(item.externalVideoUrl) : null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setOpenVideo(item)}
                className="group relative aspect-video overflow-hidden rounded-[1.25rem] bg-brand-navy text-left"
              >
                {thumbUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- external YouTube thumbnail
                  <img
                    src={thumbUrl}
                    alt={item.caption ?? ""}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                ) : item.storageUrl ? (
                  // First-frame preview for self-hosted clips — no stored poster image,
                  // but `preload="metadata"` makes the browser paint the opening frame.
                  <video src={item.storageUrl} preload="metadata" muted playsInline className="h-full w-full object-cover" />
                ) : null}
                <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition-colors group-hover:bg-black/30">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-transform group-hover:scale-110">
                    <Play size={20} fill="currentColor" />
                  </span>
                </span>
                {item.caption && (
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 text-left text-xs font-medium text-white">
                    {item.caption}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <Modal
        open={openVideo !== null}
        onClose={() => setOpenVideo(null)}
        title={openVideo?.caption || t("galleryVideos")}
        className="max-w-3xl"
      >
        {openVideo && <VideoPlayer item={openVideo} />}
      </Modal>

      <Modal
        open={openPhoto !== null}
        onClose={() => setOpenPhotoIndex(null)}
        title={openPhoto?.caption || t("galleryPhotos")}
        className="max-w-3xl"
      >
        {openPhoto && openPhotoIndex !== null && (
          <div>
            <div
              className="relative overflow-hidden rounded-brand bg-brand-navy"
              onTouchStart={handlePhotoTouchStart}
              onTouchEnd={handlePhotoTouchEnd}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- Supabase Storage image */}
              <img
                src={openPhoto.storageUrl ?? ""}
                alt={openPhoto.caption ?? ""}
                className="max-h-[70vh] w-full object-contain"
              />
              {shownPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrevPhoto}
                    aria-label="Previous photo"
                    className="absolute top-1/2 left-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur transition-colors hover:bg-black/60"
                  >
                    <ChevronLeft size={22} />
                  </button>
                  <button
                    type="button"
                    onClick={showNextPhoto}
                    aria-label="Next photo"
                    className="absolute top-1/2 right-2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur transition-colors hover:bg-black/60"
                  >
                    <ChevronRight size={22} />
                  </button>
                </>
              )}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              {openPhoto.storageUrl ? (
                <PhotoDownload
                  key={openPhoto.id}
                  url={openPhoto.storageUrl}
                  name={`media-craft-mozambique-${openPhotoIndex + 1}`}
                />
              ) : (
                <span />
              )}
              {photos.length > 1 && (
                <span className="text-xs text-slate">
                  {openPhotoIndex + 1} / {shownPhotos.length}
                </span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function VideoPlayer({ item }: { item: EventGalleryItem }) {
  const embedUrl = item.externalVideoUrl ? youtubeEmbedUrl(item.externalVideoUrl) : null;

  return (
    <div className="aspect-video w-full overflow-hidden rounded-brand bg-brand-navy">
      {embedUrl ? (
        <iframe
          src={embedUrl}
          title={item.caption ?? "Video"}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      ) : item.storageUrl ? (
        <video src={item.storageUrl} controls autoPlay className="h-full w-full" />
      ) : item.externalVideoUrl ? (
        <a
          href={item.externalVideoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-full w-full items-center justify-center text-sm font-medium text-white underline"
        >
          {item.externalVideoUrl}
        </a>
      ) : null}
    </div>
  );
}
