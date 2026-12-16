"use client";

import { useMemo } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { useCycledIndex } from "@/hooks/useCycledIndex";
import { cn } from "@/lib/utils";

/**
 * Top of /eventos (client design 2026-12-03): the group photo under a navy
 * veil, "Eventos" as the page title, then the three categories cross-fading in
 * plain bold type, same as the home hero (client 2026-12-16).
 */
export function EventsBanner() {
  const t = useTranslations("events");
  const tNav = useTranslations("nav");
  const reduce = useReducedMotion();
  const words = useMemo(
    () =>
      [t("groupTitles.events"), t("groupTitles.communication"), t("categories.reputation")],
    [t],
  );
  const index = useCycledIndex(words.length, 4500, !!reduce);

  return (
    <div className="relative isolate overflow-hidden rounded-[1.5rem] bg-[#17223a] px-4 py-8 text-center text-white sm:rounded-[2rem] sm:px-10 sm:py-10">
      <Image
        src="/images/about/intro-evento.png"
        alt=""
        fill
        priority
        sizes="100vw"
        // close on the faces (also hides the PNG's baked-in white corners)
        className="-z-10 origin-[50%_70%] scale-[1.7] object-cover"
      />
      <span aria-hidden className="absolute inset-0 -z-10 bg-[#17223a]/80" />

      {/* the visible "EVENTOS" label was removed (client 2026-12-14); the
          page keeps its h1 for screen readers and search engines */}
      <h1 className="sr-only">{tNav("events")}</h1>
      <div className="relative mx-auto flex h-[clamp(7rem,12vw,9.5rem)] w-full max-w-[1300px] items-center justify-center">
        {words.map((word, i) => (
          <span
            key={word}
            aria-hidden={index !== i}
            className={cn(
              "absolute px-2 font-body text-[clamp(1.375rem,3.5vw,3.5rem)] leading-tight font-bold tracking-wide text-balance text-white uppercase transition-opacity duration-[500ms] ease-out",
              index === i ? "opacity-100" : "opacity-0",
            )}
          >
            {word}
          </span>
        ))}
      </div>
      <p className="mx-auto mt-2 max-w-2xl font-body text-sm leading-snug sm:text-lg">{t("bannerText")}</p>
    </div>
  );
}
