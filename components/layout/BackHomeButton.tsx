"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/config/i18n";

/** Floating way back to the home page from any page outside it, landing on
 * the section the visitor came from (client 2026-12-03). Pages inside an
 * event, and a single album inside the gallery, already have their own back
 * link in the page itself — this floating one would just sit on top of
 * their photos ("o botão não pode ficar tapando as coisas"). */
export function BackHomeButton() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  if (pathname === "/" || pathname.startsWith("/eventos/") || /^\/galeria\/[^/]+$/.test(pathname)) return null;

  const href =
    pathname === "/servicos"
      ? "/#o-que-fazemos"
      : pathname === "/eventos"
        ? "/#eventos"
        : pathname.startsWith("/galeria")
          ? "/#galeria"
          : "/";

  return (
    <Link
      href={href}
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 z-30 inline-flex items-center gap-2 rounded-full bg-brand-navy px-4 py-2.5 font-body text-sm font-bold text-white shadow-[0_6px_20px_rgba(0,27,50,0.35)] ring-1 ring-white/30 transition-colors hover:bg-brand-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red sm:left-8 lg:bottom-20 lg:left-10"
    >
      <ArrowLeft aria-hidden className="h-4 w-4" strokeWidth={2.6} />
      {t("backHome")}
    </Link>
  );
}
