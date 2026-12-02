"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown } from "lucide-react";
import { siteConfig } from "@/config/site.config";
import { FacebookIcon, InstagramIcon, LinkedinIcon } from "@/components/ui/SocialIcons";
import { cn } from "@/lib/utils";

const { social } = siteConfig.contact;
const LINKS = [
  { href: social.facebook, label: "Facebook", Icon: FacebookIcon },
  { href: social.instagram, label: "Instagram", Icon: InstagramIcon },
  { href: social.linkedin, label: "LinkedIn", Icon: LinkedinIcon },
];

/** "Siga-nos" in the header (client design 2026-12-02): outlined pill, red
 * while open, over a white card with the social networks. Closes on outside click or Esc. */
export function FollowMenu() {
  const t = useTranslations("footer");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={cn(
          "inline-flex h-9 items-center gap-1 rounded-full border px-3 font-body text-xs font-bold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red sm:gap-1.5 sm:px-4 sm:text-sm xl:px-5 xl:text-[15px]",
          open
            ? "border-brand-red bg-brand-red text-white"
            : "border-brand-navy bg-white text-brand-navy hover:border-brand-red hover:text-brand-red",
        )}
      >
        {t("follow")}
        <ChevronDown
          aria-hidden
          strokeWidth={3}
          className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <ul className="absolute top-[calc(100%+0.75rem)] right-0 z-40 flex w-40 flex-col gap-1 rounded-2xl bg-white p-3 shadow-[0_4px_16px_rgba(0,0,0,0.4)]">
          {LINKS.map(({ href, label, Icon }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-lg p-2 font-body text-sm text-brand-navy transition-colors hover:bg-paper-2 hover:text-brand-red"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-brand-navy text-white">
                  <Icon size={18} />
                </span>
                {label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
