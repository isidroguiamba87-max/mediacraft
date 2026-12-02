import { useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { TeamDeck } from "./TeamDeck";

const navyCard = "rounded-[1.25rem] bg-[#17223a] px-6 py-7 text-white sm:px-8 sm:py-8";
const capsTitle = "font-body text-sm font-extrabold tracking-wide uppercase sm:text-base";
const body = "mt-1 font-body text-sm leading-relaxed text-justify text-white/90 hyphens-auto sm:text-[15px]";

/**
 * "A nossa equipa" (client design 2026-12-02): one navy card carries the
 * heading (red rule underneath, same treatment as the other section
 * titles) directly above the intro paragraph — replaces the earlier
 * separate "Equipa e relações" title bar sitting on top of its own navy
 * card. Then the portrait deck inside a white card with a red glowing
 * edge, then a navy card with "Com quem trabalhamos" and the
 * "Vamos conversar…" call to action (→ #contacto).
 */
export function Team() {
  const t = useTranslations("team");

  return (
    <section className="bg-white">
      <div className="mx-auto flex max-w-container flex-col gap-5 px-6 py-6 sm:gap-6 sm:py-8 lg:px-10">
        <div className={navyCard}>
          <h2 className="inline-block border-b-2 border-brand-red/60 pb-1 text-white">
            <span className="block font-body text-2xl leading-none font-bold tracking-wide uppercase sm:text-4xl">
              {t("introTitle")}
            </span>
          </h2>
          <p className={`${body} mt-3`}>{t("introText")}</p>
        </div>

        <div className="rounded-[1.5rem] border-2 border-brand-red/40 bg-white px-4 py-6 shadow-[0_0_18px_rgba(191,38,46,0.35)] sm:px-8 sm:py-8">
          <TeamDeck />
        </div>

        <div className={navyCard}>
          <p className={capsTitle}>{t("partnersTitle")}</p>
          <p className={body}>{t("partnersText")}</p>
          <p className={`mt-6 ${capsTitle}`}>{t("ctaTitle")}</p>
          <p className={body}>{t("ctaText")}</p>
          <a
            href="#contacto"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-brand-red px-5 py-2 font-body text-sm font-bold tracking-wide text-white uppercase transition-colors hover:bg-brand-red-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-base"
          >
            {t("ctaButton")}
            <ChevronRight aria-hidden className="h-5 w-5" strokeWidth={3} />
          </a>
        </div>
      </div>
    </section>
  );
}
