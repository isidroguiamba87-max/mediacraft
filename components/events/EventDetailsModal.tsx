"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

/**
 * "Saber mais" of a Reputação event (client 2026-12-01: "deve ser como o
 * estilo de popup que estamos a usar para mostrar mais detalhes"): the
 * event's full description in the same white card as the "Ver mais" popup
 * (PillarDetailModal) — title + ✕ fixed on top, the cover on the right (on
 * top on phones), only the text scrolls. Esc, ✕ or the backdrop close it.
 *
 * `html` is already sanitised on the server (cleanOrganizerHtml).
 */
export function EventDetailsModal({
  title,
  html,
  photo,
  closeLabel,
  onClose,
}: {
  title: string;
  html: string;
  photo: string | null;
  closeLabel: string;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const prevFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      prevFocus?.focus?.();
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-brand-navy/60 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-details-title"
        onClick={(e) => e.stopPropagation()}
        className="reveal-up relative flex max-h-[88svh] w-full max-w-3xl flex-col overflow-hidden rounded-[1.25rem] bg-white px-6 pt-5 pb-7 shadow-[0_30px_80px_rgba(0,0,0,0.35)] sm:px-8 sm:pb-8"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id="event-details-title" className="pt-2 font-display text-xl leading-tight text-brand-navy sm:text-2xl">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate transition-colors hover:bg-paper-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-red"
          >
            <X aria-hidden className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>
        <span aria-hidden className="mt-2 block h-0.5 w-12 bg-brand-red" />

        <div className="mt-5 grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-5 sm:grid-cols-[1fr_13rem] sm:grid-rows-[minmax(0,1fr)] sm:gap-7">
          {photo && (
            <div className="relative aspect-[16/9] max-h-[28svh] shrink-0 self-start overflow-hidden rounded-2xl border border-line sm:order-2 sm:aspect-[4/5] sm:max-h-none">
              {/* eslint-disable-next-line @next/next/no-img-element -- remote Pulse / Supabase media */}
              <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
            </div>
          )}

          <div
            className={`min-h-0 overflow-y-auto overscroll-contain pr-1 font-body text-sm leading-[1.6] text-ink/80 text-justify hyphens-auto sm:order-1 sm:text-[15px] [&_a]:underline [&_a]:underline-offset-2 [&_b]:font-bold [&_b]:text-brand-navy [&_h1]:font-bold [&_h1]:text-brand-navy [&_h2]:font-bold [&_h2]:text-brand-navy [&_h3]:font-bold [&_h3]:text-brand-navy [&_li]:mt-1 [&_ol]:mt-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-2.5 [&_p]:first:mt-0 [&_strong]:font-bold [&_strong]:text-brand-navy [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5 ${photo ? "" : "row-span-2 sm:col-span-2"}`}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
