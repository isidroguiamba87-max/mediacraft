"use client";

import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import type { PulseEventDetail } from "@/lib/pulse/types";

/**
 * First screen of a Reputação event (client mock 2026-11-29): the client's
 * cover photo under the event's overlay; across the top the client's logo
 * in a tile and its name in a bar, both in the event's accent colour
 * (`--brand-red`, set per event in the admin — yellow for Aeroportos de
 * Moçambique), text in `--accent-ink` so it stays legible on light accents;
 * under them a big white card with the case description (justified) and
 * "Saber mais" / "Ver galeria" pills, again in the accent.
 */
export function ReputationHero({
  event,
  logoUrl,
  paragraphs,
  onMoreClick,
  onGalleryClick,
  galleryLabel,
}: {
  event: PulseEventDetail;
  logoUrl: string | null;
  paragraphs: string[];
  onMoreClick: (() => void) | null;
  onGalleryClick: (() => void) | null;
  galleryLabel?: string;
}) {
  const t = useTranslations("eventTabs");
  const ink = { color: "var(--accent-ink, #ffffff)" } as const;
  const pill =
    "group inline-flex items-center gap-2 rounded-full border border-black/50 bg-brand-red px-5 py-2 font-body text-sm font-bold tracking-wide uppercase transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy sm:px-7 sm:py-2.5 sm:text-base";

  return (
    <section className="bg-white px-4 pb-4 sm:px-6 sm:pb-6 lg:px-10 lg:pb-10">
      <div className="relative flex min-h-[calc(100svh-4.5rem-1rem)] items-center justify-center overflow-hidden rounded-[1.25rem] bg-brand-navy px-4 py-12 sm:min-h-[calc(100svh-4.5rem-1.5rem)] sm:rounded-[1.75rem] sm:px-10 sm:py-16 lg:min-h-[calc(100svh-4.5rem-2.5rem)] lg:px-16">
        {event.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- remote Pulse / Supabase media
          <img src={event.coverUrl} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />
        )}
        <span
          aria-hidden
          className="absolute inset-0"
          style={{ background: "var(--event-overlay, rgb(0 27 50 / 0.45))" }}
        />

        <div className="relative w-full max-w-6xl">
          {/* logo tile + name bar */}
          <div className="flex items-stretch gap-3 sm:gap-4">
            {logoUrl && (
              <div className="grid w-24 shrink-0 place-items-center rounded-xl border border-black/40 bg-brand-red p-2 sm:w-40 sm:rounded-2xl sm:p-3">
                {/* eslint-disable-next-line @next/next/no-img-element -- Supabase Storage image */}
                <img src={logoUrl} alt="" className="max-h-12 w-full object-contain sm:max-h-16" />
              </div>
            )}
            <h1
              style={ink}
              className="flex min-h-14 flex-1 items-center rounded-xl border border-black/40 bg-brand-red px-4 py-2.5 sm:min-h-16 sm:rounded-2xl sm:px-7"
            >
              <span className="font-body text-base leading-tight font-bold tracking-wide uppercase sm:text-2xl lg:text-[1.75rem]">
                {event.title}
              </span>
            </h1>
          </div>

          {/* the case, on white */}
          <div className="mt-5 rounded-[1.5rem] bg-white px-6 py-8 text-ink shadow-[0_12px_32px_rgba(0,0,0,0.35)] sm:mt-8 sm:rounded-[2rem] sm:px-14 sm:py-14">
            {paragraphs.length > 0 && (
              <div className="flex flex-col gap-4 font-body text-lg leading-snug text-[#111] text-justify hyphens-auto sm:text-2xl lg:text-[1.75rem]">
                {paragraphs.slice(0, 2).map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            )}

            {(onMoreClick || onGalleryClick) && (
              <div className="mt-8 flex flex-wrap gap-4 sm:mt-14 sm:gap-8">
                {onMoreClick && (
                  <button type="button" onClick={onMoreClick} className={pill} style={ink}>
                    {t("knowMore")}
                    <ChevronRight aria-hidden className="h-5 w-5 transition-transform group-hover:translate-x-0.5" strokeWidth={3} />
                  </button>
                )}
                {onGalleryClick && (
                  <button type="button" onClick={onGalleryClick} className={pill} style={ink}>
                    {galleryLabel ?? t("viewGallery")}
                    <ChevronRight aria-hidden className="h-5 w-5 transition-transform group-hover:translate-x-0.5" strokeWidth={3} />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
