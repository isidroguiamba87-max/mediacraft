import { useLocale, useTranslations } from "next-intl";
import { ChevronRight } from "lucide-react";
import { TeamDeck } from "./TeamDeck";

const navyCard = "rounded-[1.25rem] bg-[#17233b] px-6 py-7 text-white sm:px-8 sm:py-8";
const body = "mt-3 max-w-5xl font-body text-base leading-snug text-white sm:text-lg";

/**
 * "A nossa equipa" (client design 2026-12-03): a navy card with the heading
 * (thin white rule) and the intro, the portrait deck in a white card with a
 * red glowing edge, then a navy card with the "Vamos conversar…" call to
 * action (→ #contacto), its title in a white pill.
 */
export function Team() {
  const t = useTranslations("team");
  const isEn = useLocale() === "en";

  return (
    <section translate={isEn ? "no" : undefined} className="bg-white">
      <div className="mx-auto flex max-w-container flex-col gap-5 px-6 py-6 sm:gap-6 sm:py-8 lg:px-10">
        <div className={navyCard}>
          <h2 className="inline-block border-b border-white/80 pr-6 pb-2 text-white">
            <span className="block font-body text-2xl leading-none font-bold tracking-wide uppercase sm:text-4xl">
              {t("introTitle")}
            </span>
          </h2>
          <p className={body}>{t("introText")}</p>
        </div>

        <div className="rounded-[1.5rem] border-2 border-brand-red/40 bg-white px-4 py-6 shadow-[0_0_18px_rgba(191,38,46,0.35)] sm:px-8 sm:py-8">
          <TeamDeck />
        </div>

        <div className={navyCard}>
          <p className="-ml-3 inline-block rounded-xl bg-white px-3 py-1.5 font-body text-sm font-extrabold tracking-wide text-brand-navy uppercase sm:text-lg">
            {t("ctaTitle")}
          </p>
          <p className={body}>{t("ctaText")}</p>
          <a
            href="#contacto"
            className="mt-5 -ml-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-red px-4 py-2 font-body text-sm font-bold tracking-wide text-white uppercase transition-colors hover:bg-brand-red-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:text-base"
          >
            {t("ctaButton")}
            <ChevronRight aria-hidden className="h-5 w-5" strokeWidth={3} />
          </a>
        </div>
      </div>
    </section>
  );
}
