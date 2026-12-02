import { useTranslations } from "next-intl";
import { HistoryText } from "./HistoryText";

/**
 * "A nossa história" (client design 2026-11-29): big uppercase navy heading
 * with a light red rule, the red uppercase subtitle, the short summary in
 * bold (full story behind a small "Saber mais" pill).
 */
export function History() {
  const th = useTranslations("about.history");
  const paragraphs = th.raw("paragraphs") as string[];
  const summary = th.raw("summary") as string[];

  return (
    <section id="historia" className="bg-white pt-6 pb-6 sm:pt-8 sm:pb-8">
      <div className="mx-auto max-w-container px-6 lg:px-10">
        <h2 className="inline-block border-b-[1.5px] border-[color-mix(in_srgb,var(--brand-red)_55%,white)] pb-2 text-brand-navy">
          <span className="font-body text-3xl leading-none font-bold tracking-tight uppercase sm:text-[2.75rem]">
            {th("eyebrow")}
          </span>
        </h2>

        <p className="mt-5 font-body text-lg font-bold tracking-wide text-brand-red uppercase sm:text-xl">
          {th("title").replace(/\.$/, "")}
        </p>

        <HistoryText
          summary={summary}
          paragraphs={paragraphs}
          readMore={th("knowMore")}
          readLess={th("showLess")}
        />
      </div>
    </section>
  );
}
