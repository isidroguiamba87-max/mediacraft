import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/config/i18n";
import { formatEventLocation, intlLocale } from "@/lib/utils";
import type { PulseEvent } from "@/lib/pulse/types";
import { CoverImage } from "@/components/ui/CoverImage";

/**
 * Events-grid card: photo on top (navy block when the event has no cover),
 * white foot with the red uppercase title and a one-line grey
 * "place | dates" caption. Soft dark shadow all round; the whole card is
 * the link.
 */
export function EventTile({
  event,
  caption: captionOverride,
  tone = "red",
  nameOnly = false,
  badge,
}: {
  event: PulseEvent;
  /** Replaces the "place | dates" line (Comunicação: its channels). */
  caption?: string | null;
  tone?: "red" | "gold" | "navy";
  /** Reputação cards (client mock 2026-11-29): just the client's name,
   * up to two lines, no "place | dates" line. */
  nameOnly?: boolean;
  /** Category pill above the title (/eventos, client design 2026-12-03);
   * the Media Craft Mozambique logo then stands in for a missing cover. */
  badge?: string;
}) {
  const locale = useLocale();
  const t = useTranslations("events");
  const dates = formatEventDates(
    event.scheduleDates.map((d) => d.date),
    locale,
  );
  const place = event.location?.name ? formatEventLocation(event.location) : "";
  const caption = captionOverride || [place, dates].filter(Boolean).join(" | ");

  return (
    <Link
      href={`/eventos/${event.id}`}
      className="group flex flex-col overflow-hidden rounded-[1.25rem] bg-white shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-shadow duration-300 hover:shadow-[0_10px_28px_rgba(0,0,0,0.42)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-red"
    >
      <div className="relative aspect-[9/5] overflow-hidden bg-brand-navy">
        {badge && !event.coverUrl && (
          <Image
            src="/logo/logo.png"
            alt=""
            width={3914}
            height={1138}
            className="absolute top-1/2 left-1/2 h-auto w-1/3 -translate-x-1/2 -translate-y-1/2 opacity-30"
          />
        )}
        {event.coverUrl && (
          <CoverImage
            src={event.coverUrl}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className={nameOnly ? "flex min-h-[4.75rem] items-center px-4 py-3 sm:px-5" : "px-5 pt-3 pb-4 sm:px-5"}>
        {badge && (
          <span
            className={`mb-2 inline-block rounded-full px-3 py-0.5 font-body text-xs font-bold text-white ${
              tone === "gold" ? "bg-[#D4962B]" : tone === "navy" ? "bg-brand-navy" : "bg-brand-red"
            }`}
          >
            {badge}
          </span>
        )}
        <h3
          className={`${nameOnly ? "line-clamp-2 sm:text-lg" : "truncate sm:text-xl"} font-body text-lg leading-tight font-bold tracking-tight uppercase ${
            tone === "gold" ? "text-[#D4962B]" : tone === "navy" ? "text-brand-navy" : "text-brand-red"
          }`}
        >
          {event.title}
        </h3>
        {caption && !nameOnly && (
          <p className="mt-1.5 truncate font-body text-[13px] text-slate sm:text-sm">{caption}</p>
        )}
        <span className="sr-only">{t("card.viewDetails")}</span>
      </div>
    </Link>
  );
}

/**
 * "22 & 23 de Julho de 2026" style range. Days in the same month/year are
 * joined ("22, 23 & 24"); dates spanning months fall back to listing each
 * full date. Single date → "14 de outubro de 2026".
 */
function formatEventDates(isoDates: string[], locale: string) {
  if (isoDates.length === 0) return "";
  const dates = [...new Set(isoDates.map((d) => d.slice(0, 10)))]
    .sort()
    .map((d) => new Date(`${d}T12:00:00`));
  const joinDays = (days: string[]) =>
    days.length === 1 ? days[0] : `${days.slice(0, -1).join(", ")} & ${days[days.length - 1]}`;

  const month = (d: Date) => new Intl.DateTimeFormat(intlLocale(locale), { month: "long" }).format(d);
  const sameMonth = dates.every(
    (d) => d.getMonth() === dates[0].getMonth() && d.getFullYear() === dates[0].getFullYear(),
  );

  const full = (days: string, d: Date) => {
    const m = month(d);
    const y = d.getFullYear();
    if (locale === "en") return `${m.charAt(0).toUpperCase() + m.slice(1)} ${days}, ${y}`;
    if (locale === "fr") return `${days} ${m} ${y}`;
    return `${days} de ${m} de ${y}`;
  };

  if (sameMonth) return full(joinDays(dates.map((d) => String(d.getDate()))), dates[0]);
  return dates.map((d) => full(String(d.getDate()), d)).join(" & ");
}
