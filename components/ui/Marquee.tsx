import { cn } from "@/lib/utils";

/** Infinite horizontal scroller — duplicates children once so the loop is
 * seamless, pauses on hover, and disables itself under
 * prefers-reduced-motion (see .marquee-track in app/globals.css). Each copy
 * carries its own trailing gap (padding, not a flex gap between the two), so
 * the -50% shift lands exactly on the start of the second copy — no jump. */
export function Marquee({
  children,
  className,
  duration,
}: {
  children: React.ReactNode;
  className?: string;
  /** Seconds for one full loop; defaults to 70s (app/globals.css). */
  duration?: number;
}) {
  const half = "flex shrink-0 items-center gap-6 pr-6 sm:gap-10 sm:pr-10 lg:gap-12 lg:pr-12";
  return (
    <div className={cn("marquee overflow-hidden", className)}>
      <div
        className="marquee-track flex w-max items-center"
        style={duration ? ({ "--marquee-duration": `${duration}s` } as React.CSSProperties) : undefined}
      >
        <div className={half}>{children}</div>
        <div className={half} aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
