"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/config/i18n";
import { mainNav, sectionNav } from "@/config/site.config";
import { useActiveSection } from "@/hooks/useActiveSection";
import { cn } from "@/lib/utils";

const SPY_IDS = Object.keys(sectionNav);

/**
 * One-page nav (2026-11-11): Início · Sobre Nós · Galeria · Contacto, all
 * anchors on the home page (smooth scroll + header offset come from CSS —
 * `scroll-behavior` on <html>, `scroll-mt-20` on each section). On the home
 * page the link of the section in view is highlighted (scroll-spy); on any
 * other page (an event) "Início" stays lit.
 */
export function Nav({ className }: { className?: string }) {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const section = useActiveSection(SPY_IDS);
  const activeKey = section ? sectionNav[section] : pathname === "/" ? "home" : null;

  return (
    <nav className={cn("flex items-center gap-3", className)}>
      {mainNav.map((item) => {
        const active = activeKey === item.key;
        return (
          <Link
            key={item.key}
            href={item.href}
            className={cn(
              // Client design 2026-11-29: every link is a pill — navy outline,
              // the active one filled red.
              "rounded-full border px-5 py-1.5 font-body text-sm font-bold transition-colors lg:px-6 lg:text-[15px]",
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
