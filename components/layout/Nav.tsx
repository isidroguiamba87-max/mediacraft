"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/config/i18n";
import { mainNav } from "@/config/site.config";
import { useActiveNavKey } from "@/hooks/useActiveNavKey";
import { cn } from "@/lib/utils";

/**
 * One-page nav (2026-11-11): Início · Serviços · Eventos · Galeria ·
 * Sobre Nós · Contactos (client order 2026-12-03), all anchors on the home page (smooth scroll + header offset come from CSS —
 * `scroll-behavior` on <html>, `scroll-mt-20` on each section). On the home
 * page the link of the section in view is highlighted (scroll-spy); on any
 * other page (an event) "Início" stays lit.
 */
export function Nav({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const activeKey = useActiveNavKey();

  return (
    <nav className={cn("flex items-center gap-1.5 xl:gap-3", className)}>
      {mainNav.map((item) => {
        const active = activeKey === item.key;
        return (
          <Link
            key={item.key}
            href={item.href}
            className={cn(
              // Client design 2026-11-29: every link is a pill — navy outline,
              // the active one filled red.
              "rounded-full border px-3 py-1.5 font-body text-xs font-bold whitespace-nowrap transition-colors xl:px-5 xl:text-[15px] 2xl:px-7",
              active
                ? "border-brand-red bg-brand-red text-white"
                : "border-brand-navy text-brand-navy hover:border-brand-red hover:text-brand-red",
            )}
            aria-current={active ? "true" : undefined}
          >
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );
}
