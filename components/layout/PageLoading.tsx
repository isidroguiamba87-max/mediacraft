import { Loader2 } from "lucide-react";

/** Shown instantly by each top-level page's `loading.tsx` while its data
 * (Pulse, Supabase) is still being fetched server-side — without it the
 * browser shows nothing at all between the nav click and the page
 * appearing, which reads as the site being stuck ("demora muito tempo para
 * mudar", 2026-12-03).
 *
 * `tone: "navy"` is for routes whose first real content is the navy
 * EventHero (an event's own page) — a white flash right before it would
 * be a visible, jarring colour flip. */
export function PageLoading({ tone = "white" }: { tone?: "white" | "navy" }) {
  return (
    <div className={`grid min-h-[70vh] place-items-center ${tone === "navy" ? "bg-brand-navy" : "bg-white"}`}>
      <Loader2
        aria-hidden
        className={`h-8 w-8 animate-spin ${tone === "navy" ? "text-white" : "text-brand-red"}`}
        strokeWidth={2.5}
      />
      <span className="sr-only">A carregar…</span>
    </div>
  );
}
