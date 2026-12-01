"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePageLoadSeed, pickStablePhoto } from "@/hooks/usePageLoadSeed";
import { cn } from "@/lib/utils";
import { pillarDetails } from "@/content/pillarDetails";
import { PillarDetailModal } from "./PillarDetailModal";

// One-page brief (2026-11-11): ~6 s per panel, loop, Eventos → Comunicação
// → Reputação (the intro video only plays once, before the first loop).
const WORD_MS = 6000;
/** Display order, as indexes into the i18n `showcase.pillars` arrays
 * (stored Comunicação, Reputação, Eventos). */
const ORDER = [2, 0, 1] as const;
// 2026-11-17: client's new "Media Craft - Abertura.mp4" (desktop); mobile unchanged.
const INTRO_VIDEO_SRC = "/video/hero-intro-2026.mp4";
// Shot specifically for a tall/portrait screen (confirmed: vertical
// framing, not just the desktop clip letterboxed) — picked over the
// desktop source below `sm`'s breakpoint (640px) via the <source media>
// query, same cutoff the object-fit split a few lines down already used.
// The browser itself decides which one to fetch, so a visitor never
// downloads both.
const INTRO_VIDEO_SRC_MOBILE = "/video/hero-intro-mobile.mp4";
const MOBILE_BREAKPOINT_QUERY = "(max-width: 639px)";
// How long before the video's own end the crossfade into the normal hero
// starts (2026-10-26: "quando começa a desaparecer logo aparece o
// primeiro título... de forma suave" — the handoff needs to be under way
// before the video actually finishes, not triggered only once it does).
const INTRO_FADE_SECONDS = 1.2;

/** Chrome occasionally rejects `play()` with "video-only background media
 * was paused to save power" (confirmed live) even for a call made
 * directly inside a click handler — a known, usually transient Chrome
 * quirk. One short retry clears it in practice; only give up and fall
 * through to the plain hero after that second attempt also fails. */
async function playVideo(video: HTMLVideoElement, onGiveUp: () => void) {
  try {
    await video.play();
  } catch {
    await new Promise((r) => setTimeout(r, 200));
    try {
      await video.play();
    } catch {
      onGiveUp();
    }
  }
}

/** One photo set per `showcase.pillars` entry, same order across every
 * locale (Comunicação/Communication, Reputação/Reputation, Eventos/
 * Events — confirmed in messages/*.json) — indexed rather than matched
 * by (translated) word. `undefined` for a theme with no photo yet; the
 * background just stays the plain wash for it (2026-10-22: "o que
 * faltar deixa em branco").
 *
 * Only 3 pillars now — "Conteúdos" was dropped (2026-11-11: "só
 * ficamos com três títulos... Eventos, Comunicação e Reputação, o
 * outro remova"); see messages/*.json's `showcase.pillars`/
 * `pillarDescriptions`, which dropped their 4th entry the same way. */
const PILLAR_PHOTOS: (string[] | undefined)[] = [
  // 2026-10-27: swapped to a different photo for the hero specifically
  // ("essa deve ser a imagem a ser usada agora com o título Comunicação
  // na tela de início") — `content/services.ts`'s own "Comunicação" card
  // further down the page keeps the original `communication.jpg`, this
  // is a separate file so that section is unaffected.
  ["/images/home-services/communication-hero.jpg"],
  // 2026-10-31: "podes fazer o uso da imagem de reputação que está aqui no
  // projeto" — fills what used to be the one blank pillar.
  ["/images/home-services/Reputation.png"],
  // 2026-11-11: swapped to the audience/stage photo specifically matched
  // to the new dark-overlay hero design ("esse aqui deve ser o novo
  // visual da tela de início") — events-1/2.jpg stay as they were,
  // content/services.ts's own "Eventos" card further down the page
  // keeps using those, unaffected by this hero-only change.
  ["/images/services/events.jpg"],
];

export function ShowcaseHero() {
  const t = useTranslations("showcase");
  const tHero = useTranslations("hero");
  const pillars = useMemo(() => {
    const raw = t.raw("pillars") as string[];
    return ORDER.map((i) => raw[i]).filter((w): w is string => !!w);
  }, [t]);
  // One paragraph per pillar, same index as PILLAR_PHOTOS/pillars — swaps
  // in alongside the photo and headline as the cycle advances, replacing
  // the single fixed tagline the hero used to show regardless of theme.
  const pillarDescriptions = useMemo(() => {
    const raw = t.raw("pillarDescriptions") as string[];
    return ORDER.map((i) => raw[i] ?? "");
  }, [t]);
  const photos = ORDER.map((i) => PILLAR_PHOTOS[i]);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduceMotion = useReducedMotion();
  const pageLoadSeed = usePageLoadSeed();

  // The branded intro video, shown once before the sand-headline word
  // cycle begins (2026-10-26: "sempre que uma pessoa abrir a página deve
  // ver um vídeo, só depois disso é que muda para os 4 temas"). Starts
  // "playing" so the very first paint already hides the hero behind it
  // (server and client agree, no reduced-motion special-case needed at
  // this point — see the effect below for that).
  const [videoPhase, setVideoPhase] = useState<"playing" | "fading" | "done">("playing");
  const videoRef = useRef<HTMLVideoElement>(null);

  // Skip the video outright for prefers-reduced-motion — a render-time
  // adjustment (React's own pattern for "derive state from a changing
  // value") rather than a `useEffect` calling `setState` directly, same
  // workaround this project already uses elsewhere (e.g. ConnectModal's
  // `prevOpen` comparison) for the `set-state-in-effect` lint rule.
  const [prevReduceMotion, setPrevReduceMotion] = useState(reduceMotion);
  if (reduceMotion !== prevReduceMotion) {
    setPrevReduceMotion(reduceMotion);
    if (reduceMotion && videoPhase !== "done") setVideoPhase("done");
  }

  // The word cycle freezes while the pointer rests on the word, same as
  // while the intro video is still showing — the first pillar a visitor
  // sees should always be the actual first one, not whichever the timer
  // had already ticked to behind the video (2026-10-26: "logo aparece o
  // primeiro título").
  const [active, setActive] = useState(0);
  // "Ver mais" popup (2026-11-19) — holds the pillar that was on screen
  // when it was opened; the cycle stays paused while it's up.
  const [detailFor, setDetailFor] = useState<number | null>(null);
  // ORDER[0] is "Eventos Corporativos" (display position 0)
  const showBand = videoPhase === "done" && active === 0;
  const paused = hovered || focused || detailFor !== null || videoPhase !== "done" || !!reduceMotion;
  // Restarted on every change of `active` (auto or a dot click), so a jump
  // always gets a full 6 s before the next panel. Cleared on unmount.
  useEffect(() => {
    if (paused || pillars.length <= 1) return;
    const id = setTimeout(() => setActive((v) => (v + 1) % pillars.length), WORD_MS);
    return () => clearTimeout(id);
  }, [paused, active, pillars.length]);

  const closeDetail = () => setDetailFor(null);
  // Arrows on both sides of the card (client 2026-12-01: "botões no lado
  // esquerdo e direito… fazer passar esses temas") — wrap around; the
  // auto-advance timer restarts from the new panel (effect above).
  const step = (dir: 1 | -1) => setActive((v) => (v + dir + pillars.length) % pillars.length);

  // Autoplay (muted) on mount — tried ourselves rather than relying only
  // on the `autoPlay` attribute, so a browser that blocks it still falls
  // through to the normal hero instead of leaving a frozen, unplayed
  // video covering everything. The `setState` lives inside the promise's
  // rejection callback, not the effect body itself, which is the
  // "subscribe to an external system, setState in its callback" shape the
  // lint rule's own description allows.
  useEffect(() => {
    if (reduceMotion || !videoRef.current) return;
    playVideo(videoRef.current, () => setVideoPhase("done"));
  }, [reduceMotion]);

  // The header's replay button (HeroVideoReplayButton) lives outside this
  // component's tree entirely — a plain window event is the simplest way
  // to signal "play it again" across that boundary. The video element
  // itself is never unmounted (see the render below) specifically so this
  // handler's `videoRef.current` is always live and so Chrome doesn't
  // treat a freshly-created element as unengaged "background media" and
  // immediately suspend it again (confirmed live: a remount-based replay
  // hit "AbortError: ...video-only background media was paused to save
  // power" on the second play) — reusing the same element and just
  // resetting its position plays reliably instead.
  useEffect(() => {
    function onReplay() {
      const v = videoRef.current;
      if (!v) return;
      setVideoPhase("playing");
      v.currentTime = 0;
      playVideo(v, () => setVideoPhase("done"));
    }
    window.addEventListener("mediacraft:replay-hero-video", onReplay);
    return () => window.removeEventListener("mediacraft:replay-hero-video", onReplay);
  }, []);

  return (
    <section
      aria-roledescription="carousel"
      aria-label={tHero("carousel")}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      className="flex min-h-[calc(100svh-5rem)] flex-col bg-paper px-6 pt-4 pb-6 sm:px-10 sm:pt-6 sm:pb-10 lg:px-16 lg:pb-16"
    >
      {/* Intro band above the pillar card (client design 2026-11-29): the
          three areas in one bold line, the one-sentence pitch and a
          "Conheça a Media Craft" pill to the About section. Only once the
          intro video is over (the video takes the whole area) and only
          while "Eventos Corporativos" is the pillar on screen — it opens
          and closes smoothly (grid-rows 0fr↔1fr) so the card below glides
          instead of jumping. */}
      <div
        aria-hidden={!showBand}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-700 ease-out motion-reduce:transition-none",
          showBand ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0",
        )}
      >
      <div className="min-h-0 overflow-hidden">
      <div className="mb-5 rounded-[1.5rem] bg-[#1f2340] px-6 py-6 text-center text-white sm:mb-7 sm:rounded-[2rem] sm:px-12 sm:py-7">
        <p className="font-body text-sm font-bold tracking-wide uppercase sm:text-lg">{tHero("banner.title")}</p>
        <p className="mx-auto mt-2 max-w-4xl font-body text-sm leading-snug font-light text-white/90 sm:text-lg">
          {tHero("banner.text")}
        </p>
        <a
          href="#sobre-nos"
          tabIndex={showBand ? undefined : -1}
          className="mt-5 inline-flex items-center rounded-full bg-white px-6 py-2 font-body text-sm font-bold tracking-wide text-brand-navy uppercase transition-colors hover:bg-white/90 sm:px-8 sm:text-base"
        >
          {tHero("banner.cta")}
        </a>
      </div>
      </div>
      </div>

      {/* The card itself: rounded corners + overflow-hidden clip the photo
       * underneath to match, white margin around it coming from the
       * section's own padding above (2026-11-11: "olhe as bordas
       * brancas... tem aqui a imagem com a frase no centro" — the hero
       * isn't full-bleed in the new design, it's an inset card;
       * "esse retângulo da foto está muito grande... ter bordas brancas
       * mais grandes" — margin bumped up further so the card itself
       * reads smaller against the white page background. No top padding
       * though — "temos na parte da navbar a parte branca que eu quero
       * para a parte de cima... apenas deixa isso nos lados esquerdo e
       * direito": the header's own white background already is the top
       * margin, so the card starts right under it, flush, with the
       * white gutter only left/right/bottom). */}
      <div className="relative flex flex-1 flex-col items-center justify-start overflow-hidden rounded-[1.5rem] bg-brand-navy px-12 pt-10 pb-12 text-center sm:justify-center sm:px-24 sm:rounded-[2rem] sm:py-16">
      {/* The themed photo behind everything, with a flat dark wash over it
       * so white text stays legible regardless of what's in the photo
       * (2026-11-11: "esse aqui deve ser o novo visual da tela de início" —
       * replaces the previous light wash + navy text treatment; same
       * dark-overlay-over-photo pattern EventHero already uses). */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {photos.map((images, i) =>
          images && images.length > 0 ? (
            <Image
              key={i}
              src={pickStablePhoto(images, pageLoadSeed)}
              alt=""
              fill
              priority={i === 0}
              sizes="100vw"
              // Stage/conference photos tend to put their busiest content
              // (screens, banners) in the upper-middle band — exactly
              // where the title/subtitle sit. Favoring the lower portion
              // puts calmer content (floor, crowd) behind the text instead.
              style={{ objectPosition: "50% 68%" }}
              className={cn(
                "object-cover transition-opacity duration-[1200ms] ease-out",
                active === i ? "opacity-100" : "opacity-0",
              )}
            />
          ) : null,
        )}
        <div className="absolute inset-0 bg-brand-navy/70" />
      </div>

      <div className="relative flex w-full max-w-[1500px] flex-col items-center">
        {/* Plain bold word, cross-fading between pillars — replaces the
         * sand-particle canvas (SandHeadline) for this redesign
         * (2026-11-11: "tem uma coisa as letras... mostra exatamente como
         * deve ficar" — the mockup's title is clean solid type, not a
         * grain texture). Stacked absolutely so the crossfade doesn't
         * reflow layout; hover still pauses the cycle, same as before. */}
        <div className="relative flex h-[clamp(3rem,9vw,6rem)] w-full max-w-[1300px] items-center justify-center">
          <span className="sr-only">{pillars.join(", ")}</span>
          {pillars.map((word, i) => (
            <span
              key={word}
              aria-hidden={active !== i}
              className={cn(
                // Fluid size tied to the viewport width so the longest
                // pillar ("COMMUNICATION", 13 caps) always fits on one line
                // inside the card on phones — a fixed text-6xl overflowed
                // both edges on mobile (2026-11-17). Caps at the old
                // desktop size (text-8xl = 6rem).
                "absolute px-2 font-body text-[clamp(1.5rem,5.6vw,4rem)] leading-none font-bold tracking-wide whitespace-nowrap text-white uppercase transition-opacity duration-[800ms] ease-out",
                active === i ? "opacity-100" : "opacity-0",
              )}
            >
              {word}
            </span>
          ))}
        </div>

        {/* One paragraph per pillar (pillarDescriptions[active]) — replaces
         * the single fixed tagline that used to show here regardless of
         * which theme was active. Still the page's one real <h1>, just
         * longer copy now; same text content for every visitor and for
         * search engines regardless of which pillar happened to be
         * animating in when the page was crawled. */}
        <h1
          className="reveal-up mt-6 max-w-4xl font-body text-base leading-snug font-light text-white sm:mt-10 sm:text-2xl"
          style={{ animationDelay: "0.1s" }}
        >
          {pillarDescriptions[active]}
        </h1>

        <div
          className="reveal-up mt-8 flex flex-wrap justify-center gap-4 sm:mt-14 sm:gap-6"
          style={{ animationDelay: "0.3s" }}
        >
          {/* "Saiba mais" opens the full text for the pillar on screen in a
              popup over its photo; "Explorar eventos" goes to the events
              (client design 2026-11-29: two white pills, in that order). */}
          <motion.span whileTap={{ scale: 0.95 }} className="inline-flex">
            <button
              type="button"
              onClick={() => setDetailFor(active)}
              aria-haspopup="dialog"
              className="inline-flex items-center rounded-full bg-white px-6 py-2 font-body text-sm font-bold tracking-wide text-brand-navy uppercase transition-colors hover:bg-white/90 sm:px-8 sm:py-2.5 sm:text-base"
            >
              {tHero("learnMore")}
            </button>
          </motion.span>
          <motion.span whileTap={{ scale: 0.95 }} className="inline-flex">
            <a
              href="#eventos"
              className="inline-flex items-center rounded-full bg-white px-6 py-2 font-body text-sm font-bold tracking-wide text-brand-navy uppercase transition-colors hover:bg-white/90 sm:px-8 sm:py-2.5 sm:text-base"
            >
              {tHero("secondaryCta")}
            </a>
          </motion.span>
        </div>
      </div>

      {pillars.length > 1 &&
        ([-1, 1] as const).map((dir) => (
          <button
            key={dir}
            type="button"
            onClick={() => step(dir)}
            aria-label={tHero(dir < 0 ? "previous" : "next")}
            className={cn(
              "absolute top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/40 backdrop-blur-sm transition-colors hover:bg-white hover:text-brand-navy focus-visible:bg-white focus-visible:text-brand-navy focus-visible:outline-none sm:h-14 sm:w-14",
              dir < 0 ? "left-2 sm:left-6" : "right-2 sm:right-6",
            )}
          >
            {dir < 0 ? (
              <ChevronLeft aria-hidden className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={2.5} />
            ) : (
              <ChevronRight aria-hidden className="h-5 w-5 sm:h-7 sm:w-7" strokeWidth={2.5} />
            )}
          </button>
        ))}

      {detailFor !== null && pillarDetails[ORDER[detailFor]] && (
        <PillarDetailModal
          detail={pillarDetails[ORDER[detailFor]]}
          photo={photos[detailFor]?.[0]}
          closeLabel={tHero("close")}
          onClose={closeDetail}
        />
      )}

      {/* Segmented panel indicators removed (2026-11-17: "não é preciso
       * ter") — the pillars still cycle on their own. */}

      {!reduceMotion && (
        // Solid navy backdrop behind the video, not just the video itself
        // — the mobile source below is its own vertical clip so
        // `object-cover` fills the screen cleanly either way, but this
        // still covers the brief gap before the chosen <source> has
        // enough data to paint a frame.
        <div
          aria-hidden
          className={cn(
            "absolute inset-0 bg-brand-navy transition-opacity duration-[1200ms] ease-out",
            videoPhase === "playing" ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <video
            ref={videoRef}
            muted
            playsInline
            preload="auto"
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (videoPhase === "playing" && v.duration && v.currentTime >= v.duration - INTRO_FADE_SECONDS) {
                setVideoPhase("fading");
              }
            }}
            onEnded={() => setVideoPhase("done")}
            className="h-full w-full object-cover"
          >
            {/* The browser picks the first matching <source> at load
             * time and only fetches that one — a visitor never
             * downloads both clips. */}
            <source src={INTRO_VIDEO_SRC_MOBILE} media={MOBILE_BREAKPOINT_QUERY} />
            <source src={INTRO_VIDEO_SRC} />
          </video>
        </div>
      )}
      </div>
    </section>
  );
}
