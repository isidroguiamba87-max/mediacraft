"use client";

import { useState, type ImgHTMLAttributes } from "react";

/**
 * A plain <img> for remote covers (Pulse / Supabase) that simply disappears
 * when the file can't be loaded — the card's own background (navy) shows
 * instead of the browser's broken-image icon (2026-12-01: Pulse's image
 * server answering 404).
 */
export function CoverImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!props.src || failedSrc === props.src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- remote media; alt comes from props
    <img {...props} onError={() => setFailedSrc(String(props.src))} />
  );
}
