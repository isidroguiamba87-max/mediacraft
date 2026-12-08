import { useLocale, useTranslations } from "next-intl";
import { Target } from "lucide-react";

const VALUE_KEYS = ["boldness", "inclusion", "curiosity", "empathy"] as const;

/** White rounded card with a thin dark-red edge (client design 2026-12-03). */
const cardClass =
  "rounded-[1.25rem] border-2 border-[#7a1f33] bg-white px-3 pt-3 pb-7 sm:px-5 sm:pb-9";

type Icon = (props: { className?: string }) => React.ReactNode;

// Solid glyphs of the mock (lucide only has them outlined).
const TargetIcon: Icon = ({ className }) => <Target aria-hidden className={className} strokeWidth={2.4} />;
const EyeIcon: Icon = ({ className }) => (
  <svg aria-hidden viewBox="0 0 24 24" className={className}>
    <path fill="currentColor" d="M12 4C6.5 4 2.3 8 .5 12c1.8 4 6 8 11.5 8s9.7-4 11.5-8c-1.8-4-6-8-11.5-8Z" />
    <circle cx="12" cy="12" r="5" fill="#17233b" />
    <circle cx="12" cy="12" r="3.4" fill="currentColor" />
    <circle cx="13.4" cy="10.6" r="1.6" fill="#17233b" />
  </svg>
);
const RosetteIcon: Icon = ({ className }) => (
  <svg aria-hidden viewBox="0 0 24 24" className={className}>
    <path fill="currentColor" d="m7.5 13.5-2.5 9 3.3-1.5 2 2.5 1.7-6 1.7 6 2-2.5 3.3 1.5-2.5-9Z" />
    <circle cx="12" cy="8.5" r="8" fill="currentColor" stroke="#17233b" />
    <path d="m8.5 8.7 2.4 2.4 4.6-4.7" fill="none" stroke="#17233b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Full-width navy bar, icon + title centred in white. */
function CardHeading({ icon: Icon, children }: { icon: Icon; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center justify-center gap-2.5 rounded-xl bg-[#17233b] px-4 py-3 font-body text-xl leading-tight font-bold text-white sm:gap-3 sm:text-2xl xl:text-[1.75rem]">
      <Icon className="h-7 w-7 shrink-0 sm:h-8 sm:w-8" />
      {children}
    </h3>
  );
}

/**
 * Missão, Visão and Os nossos valores as three stacked cards right under the
 * Intro, on the event photo (client design 2026-12-03): navy bar with the
 * title, then the bold text; each value as a red name over its description.
 */
export function MissionVision() {
  const t = useTranslations("about");
  const isEn = useLocale() === "en";

  return (
    <section translate={isEn ? "no" : undefined} className="pt-8 pb-8 sm:pt-10 sm:pb-10">
      <div className="mx-auto flex max-w-container flex-col gap-6 px-6 sm:px-10 lg:px-16 xl:px-24">
        {(["mission", "vision"] as const).map((id) => (
          <article key={id} className={cardClass}>
            <CardHeading icon={id === "mission" ? TargetIcon : EyeIcon}>{t(`${id}.title`)}</CardHeading>
            <p className="mt-4 px-1 font-body text-base leading-snug font-bold text-ink hyphens-auto sm:mt-5 sm:px-0 sm:text-justify sm:text-xl xl:text-2xl">
              {t(`${id}.text`)}
            </p>
          </article>
        ))}

        <article className={cardClass}>
          <CardHeading icon={RosetteIcon}>{t("values.title")}</CardHeading>
          <dl className="mt-4 flex flex-col gap-4 px-1 sm:mt-5 sm:gap-5 sm:px-0">
            {VALUE_KEYS.map((key) => (
              <div key={key}>
                <dt className="font-body text-base font-bold text-brand-red sm:text-xl xl:text-2xl">
                  {t(`values.items.${key}.title`)}
                </dt>
                <dd className="font-body text-sm leading-snug font-bold text-ink hyphens-auto sm:text-justify sm:text-xl xl:text-2xl">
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
