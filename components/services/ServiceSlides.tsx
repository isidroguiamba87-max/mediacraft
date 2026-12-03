"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { services } from "@/content/services";
import { serviceDetails } from "@/content/serviceDetails";

const SLIDES = services.map((s) => serviceDetails[s.id]).filter((d) => !!d);

/**
 * Serviços page (client design 2026-12-02): one white card per area — title,
 * then its numbered points — swiped sideways. "Deslize para mais" goes to
 * the next one and, from the last, back to the first.
 */
export function ServiceSlides() {
  const t = useTranslations("services");
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => setIndex(Math.round(track.scrollLeft / track.clientWidth));
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = (i: number) => {
    const track = trackRef.current;
    track?.scrollTo({ left: (i % SLIDES.length) * track.clientWidth, behavior: "smooth" });
  };

  return (
    <section aria-roledescription="carousel" aria-label={t("carousel")} className="bg-white py-2 sm:py-4">
      <h1 className="sr-only">{t("carousel")}</h1>
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {SLIDES.map((slide, i) => (
          <div
            key={slide.title}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${SLIDES.length}`}
            inert={i !== index}
            className="flex w-full shrink-0 snap-center px-4 py-4 sm:px-10 sm:py-6 xl:px-16"
          >
            <article className="flex w-full flex-col rounded-[1.5rem] bg-white px-5 py-7 shadow-[0_0_14px_rgba(60,45,40,0.5)] sm:rounded-[2rem] sm:px-10 sm:py-10 lg:px-14">
              <h2 className="font-body text-2xl leading-tight font-bold text-brand-navy sm:text-3xl">{slide.title}</h2>

              {slide.intro.length > 0 && (
                <div className="mt-5 flex max-w-4xl flex-col gap-3 sm:mt-6">
                  {slide.intro.map((p) => (
                    <p key={p} className="font-body text-justify text-sm leading-relaxed text-brand-navy/90 hyphens-auto sm:text-base">
                      {p}
                    </p>
                  ))}
                </div>
              )}

              <ol className="mt-6 flex max-w-4xl flex-col gap-5 sm:mt-8 sm:gap-6">
                {slide.sections?.map((sec, n) => (
                  <li key={sec.title}>
                    <h3 className="font-body text-base font-bold text-brand-navy sm:text-lg">
                      <span className="text-brand-red">{n + 1}.</span> {sec.title}
                    </h3>
                    <p className="mt-2 font-body text-justify text-sm leading-relaxed text-brand-navy/90 hyphens-auto sm:text-base">{sec.text}</p>
                  </li>
                ))}
              </ol>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-8">
                <button
                  type="button"
                  onClick={() => goTo(i + 1)}
                  className="inline-flex items-center gap-2 rounded-full border border-brand-navy px-5 py-1.5 font-body text-sm font-bold text-brand-navy transition-colors hover:border-brand-red hover:bg-brand-red hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
                >
                  {t("swipeMore")}
                  <ChevronRight aria-hidden className="h-4 w-4" strokeWidth={3} />
                </button>
                <span className="font-body text-sm text-slate">
                  {i + 1} / {SLIDES.length}
                </span>
              </div>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}
