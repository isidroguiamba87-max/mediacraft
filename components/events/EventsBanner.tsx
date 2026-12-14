"use client";

import { useMemo } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import { SandHeadline } from "@/components/showcase/SandHeadline";
import { useCycledIndex } from "@/hooks/useCycledIndex";

/**
 * Top of /eventos (client design 2026-12-03): the group photo under a navy
 * veil, "Eventos" as the page title, then the three categories forming one
 * after another out of sand, in the hero's big bold type.
 */
export function EventsBanner() {
  const t = useTranslations("events");
  const tNav = useTranslations("nav");
  const reduce = useReducedMotion();
  const words = useMemo(
    () =>
      [t("groupTitles.events"), t("groupTitles.communication"), t("categories.reputation")].map((w) =>
        w.toUpperCase(),
      ),
    [t],
  );
  const index = useCycledIndex(words.length, 5000, !!reduce);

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
      <SandHeadline
        words={words}
        index={index}
        className="mx-auto h-36 w-full max-w-[1200px] font-body font-bold sm:h-40 lg:h-48"
      />
      <p className="mx-auto mt-2 max-w-2xl font-body text-sm leading-snug sm:text-lg">{t("bannerText")}</p>
    </div>
  );
}
