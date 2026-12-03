"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import type { EventGalleryItem } from "@/lib/bff";

/** Mosaic rhythm laid out sideways (2 rows, flowing by column): tall, two
 * small, a wide one… repeated. */
const SPANS = ["row-span-2", "", "", "col-span-2", "", "row-span-2", "col-span-2", ""];

const SPEED = 30; // px per second
const SLOW_SPEED = 10; // while a photo is open on top
const RESUME_AFTER_MS = 1500;

/**
 * Event gallery as a slow, endless sideways strip (client, 2026-11-29: "as
 * fotos… passarem do lado esquerdo para o direito devagar", events only — the
 * home "Galeria" keeps the mosaic). Moves left → right on its own; visitors
 * can swipe, drag, wheel or trackpad it both ways and it picks up again a
 * moment later; while a photo is open (`slow`) it keeps drifting behind at a
 * third of the speed. Too few photos to fill the width, or reduced motion →
 * a still, plain strip. The list is rendered twice for a seamless loop; the
 * second copy is aria-hidden and not focusable.
 */
export function GalleryMarquee({
  photos,
  onOpen,
  slow,
}: {
  photos: EventGalleryItem[];
  onOpen: (index: number) => void;
  slow: boolean;
}) {
  const reduce = useReducedMotion();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const [loop, setLoop] = useState(true);
  const slowRef = useRef(slow);
  useEffect(() => {
    slowRef.current = slow;
  }, [slow]);

  // Only loop when one copy is wider than the visible strip.
  useLayoutEffect(() => {
    const measure = () => {
      const scroller = scrollerRef.current;
      const group = groupRef.current;
      if (!scroller || !group) return;
      setLoop(group.offsetWidth > scroller.clientWidth);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [photos.length]);

  const holdUntil = useRef(0);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    const group = groupRef.current;
    if (!scroller || !group || !loop) return;

    const period = () => group.offsetWidth + 16; // one copy + the gap between copies
    let pos = period();
    scroller.scrollLeft = pos;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64) / 1000;
      last = now;
      const p = period();
      if (now < holdUntil.current) {
        pos = scroller.scrollLeft; // follow the visitor's own scrolling
      } else if (!reduce) {
        pos -= (slowRef.current ? SLOW_SPEED : SPEED) * dt; // content drifts left → right
      }
      // wrap within the two copies, both directions
      if (pos <= 1) pos += p;
      else if (pos >= p * 2 - 1) pos -= p;
      scroller.scrollLeft = pos;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loop, reduce, photos.length]);

  const hold = () => {
    holdUntil.current = performance.now() + RESUME_AFTER_MS;
  };

  const tiles = (copy: number) =>
    photos.map((item, i) => (
      <button
        key={`${copy}-${item.id}`}
        type="button"
        tabIndex={copy === 0 ? 0 : -1}
        aria-hidden={copy === 0 ? undefined : true}
        onClick={() => {
          if (drag.current?.moved) return;
          onOpen(i);
        }}
        className={`group relative overflow-hidden rounded-[1.25rem] bg-brand-navy text-left ${SPANS[i % SPANS.length]}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Supabase Storage image */}
        <img
          src={item.thumbUrl ?? item.storageUrl ?? ""}
          alt={copy === 0 ? (item.caption ?? "") : ""}
          draggable={false}
          loading={copy === 0 && i < 8 ? "eager" : "lazy"}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        {(item.caption || item.dayOrSession) && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1.5 font-mono text-[10px] text-white opacity-0 drop-shadow transition-opacity duration-300 group-hover:opacity-100">
            <span className="h-1 w-1 rounded-full bg-brand-red" />
            {item.caption || item.dayOrSession}
          </span>
        )}
      </button>
    ));

  const gridClass =
    "grid shrink-0 grid-flow-col-dense grid-rows-[repeat(2,140px)] auto-cols-[140px] gap-3 sm:grid-rows-[repeat(2,170px)] sm:auto-cols-[170px] sm:gap-4 lg:grid-rows-[repeat(2,185px)] lg:auto-cols-[190px]";

  return (
    <div
      ref={scrollerRef}
      onWheel={hold}
      onTouchStart={hold}
      onTouchMove={hold}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") return;
        drag.current = { x: e.clientX, left: scrollerRef.current?.scrollLeft ?? 0, moved: false };
        hold();
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        const el = scrollerRef.current;
        if (!d || !el) return;
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > 5) d.moved = true;
        el.scrollLeft = d.left - dx;
        hold();
      }}
      onPointerUp={() => {
        // let the click handler see `moved`, then clear
        setTimeout(() => (drag.current = null), 0);
      }}
      onPointerLeave={() => (drag.current = null)}
      className="-mx-6 overflow-x-auto overscroll-x-contain px-6 pb-2 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10 [&::-webkit-scrollbar]:hidden"
      style={{ cursor: loop ? "grab" : undefined }}
    >
      <div className="flex w-max gap-4">
        <div ref={groupRef} className={gridClass}>
          {tiles(0)}
        </div>
        {loop && <div className={gridClass}>{tiles(1)}</div>}
      </div>
    </div>
  );
}
