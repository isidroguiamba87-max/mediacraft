"use client";

import { usePathname } from "@/config/i18n";
import { mainNav, sectionNav } from "@/config/site.config";
import { useActiveSection } from "./useActiveSection";

const SPY_IDS = Object.keys(sectionNav);

/** Which `mainNav` item is active — shared by Nav and MobileBottomNav so
 * desktop and mobile never disagree on which tab lights up for a given
 * URL (they used to each keep their own copy of this ternary chain). */
export function useActiveNavKey(): (typeof mainNav)[number]["key"] | null {
  const pathname = usePathname();
  const section = useActiveSection(SPY_IDS);
  if (section) return sectionNav[section];
  if (pathname === "/") return "home";
  if (pathname === "/servicos") return "services";
  if (pathname.startsWith("/eventos")) return "events";
  if (pathname.startsWith("/galeria")) return "gallery";
  return null;
}
