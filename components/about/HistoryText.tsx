"use client";

import { useState } from "react";

/**
 * "A nossa história" text (client design 2026-11-29): the short three-part
 * summary in bold black, justified, lines running straight on with no gap
 * between paragraphs; a small red "Saber mais" pill underneath reveals the
 * full original narrative in the same style ("Ver menos" folds it again).
 */
export function HistoryText({
  summary,
  paragraphs,
  readMore,
  readLess,
}: {
  summary: string[];
  paragraphs: string[];
  readMore: string;
  readLess: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const body =
    "font-body text-[15px] leading-snug font-semibold text-[#111] text-justify hyphens-auto sm:text-[17px]";

  return (
    <div className="mt-3">
      <div className={body}>
        {summary.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      {expanded && paragraphs.length > 0 && (
        <div className={`reveal-up mt-4 flex flex-col gap-3 ${body}`}>
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}

      {paragraphs.length > 0 && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          className="mt-6 inline-flex items-center rounded-full bg-brand-red px-3 py-1 font-body text-[10px] font-bold tracking-wide text-white uppercase transition-colors hover:bg-brand-red-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red sm:px-3.5 sm:text-[11px]"
        >
          {expanded ? readLess : readMore}
        </button>
      )}
    </div>
  );
}
