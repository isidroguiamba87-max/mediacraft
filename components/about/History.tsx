import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { HistoryText } from "./HistoryText";

/**
 * "A nossa história" (client design 2026-12-03): big uppercase navy heading
 * with a light red rule, the red uppercase subtitle, the short summary in
 * bold (full story behind a small "Saber mais" pill), then the quote card —
 * navy on the left with the quote and the founders' sign-off in white, a
 * photo of Linda and Vanessa on the right (distinct from the one already
 * used in the "Sobre nós" intro, just above).
 */
export function History() {
  const t = useTranslations("about");
  const isEn = useLocale() === "en";
  const th = useTranslations("about.history");
  const paragraphs = th.raw("paragraphs") as string[];
  const summary = th.raw("summary") as string[];

  return (
    <section translate={isEn ? "no" : undefined} id="historia" className="bg-white pt-6 pb-6 sm:pt-8 sm:pb-8">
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

        <QuoteCard quote={t("quote")} signatureRole={t("signatureRole")} />
      </div>
    </section>
  );
}

function QuoteCard({ quote, signatureRole }: { quote: string; signatureRole: string }) {
  return (
    <figure className="mt-6 grid overflow-hidden rounded-[2rem] bg-[#1f2340] shadow-[0_8px_22px_rgba(0,0,0,0.3)] sm:mt-8 md:grid-cols-[1fr_1.15fr]">
      <div className="flex flex-col justify-center px-8 py-9 text-white sm:px-10 sm:py-10">
        <span aria-hidden className="font-display text-6xl leading-[0.6] font-bold text-white">
          “
        </span>
        <blockquote className="mt-5 font-body text-2xl leading-snug font-light italic sm:text-[1.75rem]">
          {quote}
        </blockquote>
        <figcaption className="mt-8">
          <span aria-hidden className="mb-4 block h-px w-8 bg-white" />
          <p className="font-body text-base font-bold">- Linda e Vanessa</p>
          <p className="pl-2.5 font-body text-base font-light">{signatureRole}</p>
        </figcaption>
      </div>

      <div className="relative min-h-[16rem] md:min-h-[20rem]">
        <Image
          src="/images/about/quote-gala-turismo.jpg"
          alt=""
          fill
          sizes="(max-width: 768px) 100vw, 55vw"
          style={{ objectPosition: "50% 25%" }}
          className="object-cover"
        />
      </div>
    </figure>
  );
}
