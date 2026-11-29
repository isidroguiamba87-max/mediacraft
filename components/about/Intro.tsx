import { useTranslations } from "next-intl";

/**
 * "Sobre nós" opening (client design 2026-11-29): navy heading with the red
 * rule on white, then a solid navy card — the big caps title, three
 * justified paragraphs and the four "how we work" points (caps heading +
 * text). All copy from messages/*.json `about.introTitle`,
 * `about.introParagraphs`, `about.approach`.
 */
export function Intro() {
  const t = useTranslations("about");
  const tNav = useTranslations("nav");
  const paragraphs = t.raw("introParagraphs") as string[];
  const approach = t.raw("approach") as { title: string; text: string }[];

  return (
    <section className="bg-white">
      <div className="mx-auto max-w-container px-6 pt-6 pb-6 sm:pt-8 sm:pb-8 lg:px-10">
        <h2 className="inline-block border-b-[1.5px] border-brand-red pr-6 pb-2 font-body text-3xl leading-none font-bold tracking-tight text-brand-navy uppercase sm:text-4xl">
          {tNav("about")}
        </h2>

        <div className="mt-6 rounded-[1.25rem] bg-[#17223a] px-6 py-9 text-white sm:mt-8 sm:rounded-[1.5rem] sm:px-10 sm:py-12 lg:px-12">
          <h3 className="text-white">
            <span className="block max-w-4xl font-body text-2xl leading-tight font-bold tracking-wide text-balance uppercase sm:text-3xl lg:text-[2.5rem]">
              {t("introTitle")}
            </span>
          </h3>

          <div className="mt-7 flex flex-col gap-4 font-body text-sm leading-relaxed text-justify text-white/90 hyphens-auto sm:text-base">
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <ul className="mt-9 flex flex-col gap-5">
            {approach.map((a) => (
              <li key={a.title}>
                <p className="font-body text-sm font-extrabold tracking-wide uppercase sm:text-base">{a.title}</p>
                <p className="mt-0.5 font-body text-sm leading-relaxed text-justify text-white/90 hyphens-auto sm:text-base">
                  {a.text}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
