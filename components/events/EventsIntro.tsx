import Image from "next/image";
import { useTranslations } from "next-intl";

/**
 * Opening of /eventos (client 2026-12-14): Media Craft's word on its event
 * work, laid out like "Sobre nós" — a navy card with the text beside a photo of one of its events. Stacked on phones, photo
 * last. Copy: `showcase.pillarDescriptions[2]`
 * (the same text as the hero's Eventos slide).
 */
export function EventsIntro() {
  const tShow = useTranslations("showcase");
  const text = (tShow.raw("pillarDescriptions") as string[])[2] ?? "";
  if (!text) return null;

  return (
    <div className="mt-6 grid gap-5 sm:mt-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex flex-col justify-center rounded-[1.25rem] bg-brand-navy px-4 py-8 text-white sm:rounded-[1.75rem] sm:px-5 sm:py-10">
        <p className="border-l-4 border-brand-red px-2 pl-4 text-left font-body sm:text-justify text-base leading-relaxed font-semibold hyphens-auto sm:mx-5 sm:text-lg">
          {text}
        </p>
      </div>

      <div className="relative min-h-[16rem] overflow-hidden rounded-[1.25rem] shadow-[0_0_14px_rgba(0,0,0,0.45)] sm:min-h-[22rem] sm:rounded-[1.75rem]">
        <Image
          src="/images/home-services/events-1.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="object-cover object-[50%_60%]"
        />
      </div>
    </div>
  );
}
