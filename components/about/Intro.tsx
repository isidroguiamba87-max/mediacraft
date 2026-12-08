import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";

/**
 * "Sobre nós" opening (client design 2026-12-03): navy heading with the red
 * rule on white, then two blocks side by side — a navy card (title in a
 * white box, three paragraphs, the four "how we work" points in two columns
 * with a red bar) and the founders' photo. Stacked below `xl`, photo last.
 * All copy from messages/*.json `about.introTitle`, `about.introParagraphs`,
 * `about.approach`.
 */
export function Intro() {
  const t = useTranslations("about");
  const isEn = useLocale() === "en";
  const tNav = useTranslations("nav");
  const paragraphs = t.raw("introParagraphs") as string[];
  const approach = t.raw("approach") as { title: string; text: string }[];

  return (
    <section translate={isEn ? "no" : undefined} className="bg-white">
      <div className="mx-auto max-w-container px-6 pt-6 pb-6 sm:pt-8 sm:pb-8 lg:px-10">
        <h2 className="inline-block border-b-[1.5px] border-brand-red pb-2 font-body text-3xl leading-none font-bold tracking-tight text-brand-navy uppercase sm:text-4xl">
          {tNav("about")}
        </h2>

        <div className="mt-6 grid gap-5 sm:mt-8 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className="rounded-[1.25rem] bg-brand-navy px-4 pt-4 pb-8 text-white sm:rounded-[1.75rem] sm:px-5 sm:pb-10">
            <h3 className="rounded-xl bg-white px-4 py-3 text-brand-navy sm:rounded-2xl sm:px-5">
              <span className="block font-body text-xl leading-tight font-bold tracking-wide text-balance uppercase sm:text-2xl xl:text-[1.4rem] 2xl:text-[1.75rem]">
                {t("introTitle")}
              </span>
            </h3>

            <div className="mt-5 flex flex-col gap-4 px-2 text-justify font-body text-sm leading-relaxed font-semibold hyphens-auto sm:px-5 sm:text-base xl:text-sm xl:leading-snug 2xl:text-base">
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>

            <ul className="mt-8 grid gap-6 px-2 sm:mt-8 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-7 sm:px-5">
              {approach.map((a) => (
                <li key={a.title} className="self-start border-l-4 border-brand-red pl-3">
                  <p className="font-body text-sm leading-tight font-extrabold tracking-wide uppercase sm:text-base xl:text-sm 2xl:text-base">
                    {a.title}
                  </p>
                  <p className="mt-1 text-justify font-body text-sm leading-snug text-white/90 hyphens-auto sm:text-base xl:text-sm 2xl:text-base">{a.text}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative min-h-[22rem] overflow-hidden rounded-[1.25rem] shadow-[0_0_14px_rgba(0,0,0,0.45)] sm:min-h-[30rem] sm:rounded-[1.75rem]">
            <Image
              src="/images/about/founders.jpg"
              alt="Linda Fernando e Vanessa Cadir"
              fill
              sizes="(min-width: 1280px) 70vw, 130vw"
              className="object-cover object-[46%_30%] xl:object-[44%_50%]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
