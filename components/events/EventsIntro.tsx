import Image from "next/image";
import { useTranslations } from "next-intl";

/**
 * Opening of /eventos (client 2026-12-14): Media Craft's word on its event
 * work, laid out like "Sobre nós" — a navy card with the text beside a montage of its events. Stacked on phones, photo
 * last. Copy: `showcase.pillarDescriptions[2]`
 * (the same text as the hero's Eventos slide).
 */
export function EventsIntro() {
  const tShow = useTranslations("showcase");
  const text = (tShow.raw("pillarDescriptions") as string[])[2] ?? "";
  if (!text) return null;

  return (
    <div className="mt-6 grid gap-5 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
      <div className="flex flex-col justify-center rounded-[1.25rem] bg-brand-navy px-4 py-8 text-white sm:rounded-[1.75rem] sm:px-5 sm:py-10">
        <p className="border-l-4 border-brand-red px-2 pl-4 text-left font-body text-base leading-relaxed font-semibold sm:mx-5 sm:text-lg">
          {text}
        </p>
      </div>

      {/* The client's own montage of six events, names included: always shown
          whole, never cropped (2026-12-16). */}
      <Image
        src="/images/events/eventos-media-craft.jpg"
        alt="Conferência Nacional sobre Transformação Digital, I Love Maputo, Gala de Turismo de Moçambique, BFSI Mozambique 2026, Pyne Awards Africa 2026 e CitizenConnect Africa"
        width={2560}
        height={833}
        sizes="(min-width: 1024px) 60vw, 100vw"
        className="h-auto w-full self-center"
      />
    </div>
  );
}
