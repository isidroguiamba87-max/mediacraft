import { useTranslations } from "next-intl";
import { BadgeCheck, Eye, Target, type LucideIcon } from "lucide-react";

const VALUE_KEYS = ["boldness", "inclusion", "curiosity", "empathy"] as const;

/** White rounded card with a soft red glow (client design 2026-12-02). */
const cardClass =
  "rounded-[1.25rem] border border-brand-red/40 bg-white px-3 pt-3 pb-7 shadow-[0_0_12px_rgba(191,38,46,0.5)] sm:px-5 sm:pb-9";

/** Full-width red bar, icon + title centred in white. */
function CardHeading({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center justify-center gap-2.5 rounded-xl bg-brand-red px-4 py-3 font-body text-xl leading-tight font-bold text-white sm:gap-3 sm:text-2xl xl:text-[1.75rem]">
      <Icon aria-hidden className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" strokeWidth={2.4} />
      {children}
    </h3>
  );
}

/**
 * Missão, Visão and Os nossos valores as three stacked cards right under the
 * Intro, on the event photo (client design 2026-12-02): red bar with the
 * title, then the bold text; each value as a red name over its description.
 */
export function MissionVision() {
  const t = useTranslations("about");

  return (
    <section className="pt-8 pb-8 sm:pt-10 sm:pb-10">
      <div className="mx-auto flex max-w-container flex-col gap-6 px-6 sm:px-10 lg:px-16 xl:px-24">
        {(["mission", "vision"] as const).map((id) => (
          <article key={id} className={cardClass}>
            <CardHeading icon={id === "mission" ? Target : Eye}>{t(`${id}.title`)}</CardHeading>
            <p className="mt-4 px-1 font-body text-base leading-snug font-bold text-ink hyphens-auto sm:mt-5 sm:px-0 sm:text-justify sm:text-xl xl:text-2xl">
              {t(`${id}.text`)}
            </p>
          </article>
        ))}

        <article className={cardClass}>
          <CardHeading icon={BadgeCheck}>{t("values.title")}</CardHeading>
          <dl className="mt-4 flex flex-col gap-4 px-1 sm:mt-5 sm:gap-5 sm:px-0">
            {VALUE_KEYS.map((key) => (
              <div key={key}>
                <dt className="font-body text-base font-bold text-brand-red sm:text-xl">
                  {t(`values.items.${key}.title`)}
                </dt>
                <dd className="font-body text-sm leading-snug font-semibold text-ink sm:text-lg">
                  {t(`values.items.${key}.description`)}
                </dd>
              </div>
            ))}
          </dl>
        </article>
      </div>
    </section>
  );
}
