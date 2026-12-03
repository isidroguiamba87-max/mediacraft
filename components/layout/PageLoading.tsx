import { Loader2 } from "lucide-react";

/** Shown instantly by each top-level page's `loading.tsx` while its data
 * (Pulse, Supabase) is still being fetched server-side — without it the
 * browser shows nothing at all between the nav click and the page
 * appearing, which reads as the site being stuck ("demora muito tempo para
 * mudar", 2026-12-03). */
export function PageLoading() {
  return (
    <div className="grid min-h-[70vh] place-items-center bg-white">
      <Loader2 aria-hidden className="h-8 w-8 animate-spin text-brand-red" strokeWidth={2.5} />
      <span className="sr-only">A carregar…</span>
    </div>
  );
}
