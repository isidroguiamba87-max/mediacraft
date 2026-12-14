import { useLocale, useTranslations } from "next-intl";
import { pillarDetails, pillarDetailsEn } from "@/content/pillarDetails";

/**
 * Serviços page body (client 2026-12-14): under the "O que fazemos" banner,
 * the three full texts that the home hero's "Saiba mais" opens
 * (Comunicação, Reputação, Eventos), one under the other, all on the page,
 * with no sideways swiping and no extra clicks. English uses the client's own
 * copy (verbatim, kept away from the page-wide machine translation); French
 * gets the Portuguese text machine-translated, as in the popups.
 */
export function ServicePillars() {
  const isEn = useLocale() === "en";
  const t = useTranslations("services");
  const details = isEn ? pillarDetailsEn : pillarDetails;
  const paragraph =
    "font-body text-justify text-sm leading-relaxed text-brand-navy/90 hyphens-auto sm:text-base";

  return (
    <section
      translate={isEn ? "no" : undefined}
      aria-label={t("carousel")}
      className="mx-auto flex max-w-container flex-col gap-5 px-4 py-6 sm:gap-8 sm:px-10 sm:py-10 xl:px-16"
    >
      {details.map((detail, i) => (
        <article
          key={detail.title}
          className="rounded-[1.5rem] bg-white px-5 py-7 shadow-[0_0_14px_rgba(60,45,40,0.5)] sm:rounded-[2rem] sm:px-10 sm:py-10 lg:px-14"
        >
          <h2 className="font-body text-xl leading-tight font-bold text-brand-navy [overflow-wrap:anywhere] sm:text-3xl">
            <span className="text-brand-red">
              {String(i + 1).padStart(2, "0")}.
            </span>{" "}
            {detail.title}
          </h2>
          <span aria-hidden className="mt-3 block h-0.5 w-12 bg-brand-red" />

          {detail.intro.length > 0 && (
            <div className="mt-5 flex max-w-4xl flex-col gap-3 sm:mt-6">
              {detail.intro.map((p) => (
                <p key={p} className={paragraph}>
                  {p}
                </p>
              ))}
            </div>
          )}

          {detail.listLead && (
            <p className={`mt-4 max-w-4xl ${paragraph}`}>{detail.listLead}</p>
          )}
          {detail.points && (
            <ul className="mt-3 flex max-w-4xl flex-col gap-2">
              {detail.points.map((pt) => (
                <li key={pt.label} className={`flex gap-2.5 ${paragraph}`}>
                  <span
                    aria-hidden
                    className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-red"
                  />
                  <span>
                    <strong className="font-bold text-brand-navy">
                      {pt.label}:
                    </strong>{" "}
                    {pt.text}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {detail.sections && (
            <ol className="mt-6 flex max-w-4xl flex-col gap-5 sm:mt-8 sm:gap-6">
              {detail.sections.map((sec, n) => (
                <li key={sec.title}>
                  <h3 className="font-body text-base font-bold text-brand-navy sm:text-lg">
                    <span className="text-brand-red">{n + 1}.</span> {sec.title}
                  </h3>
                  <p className={`mt-2 ${paragraph}`}>{sec.text}</p>
                </li>
              ))}
            </ol>
          )}

          {detail.outro.length > 0 && (
            <div className="mt-5 flex max-w-4xl flex-col gap-3">
              {detail.outro.map((p) => (
                <p key={p} className={paragraph}>
                  {p}
                </p>
              ))}
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
