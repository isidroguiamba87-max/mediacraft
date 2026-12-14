import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getPublicEvents } from "@/lib/pulse/endpoints";
import type { Locale } from "@/config/i18n";
import { buildMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/schema";
import { JsonLd } from "@/components/seo/JsonLd";
import { AllEvents } from "@/components/events/AllEvents";
import { EventsBanner } from "@/components/events/EventsBanner";
import { EventTile } from "@/components/events/EventTile";
import { getEventPlacements } from "@/lib/bff";
import { earliestScheduleDate } from "@/lib/utils";
import type { PulseEvent } from "@/lib/pulse/types";

/** Start date used for ordering and the year filter. Falls back to
 * `createdAt` when `scheduleDates` is empty — a real case for past events,
 * since Pulse's repository filters schedule dates to `date >= now`. */
function startTime(e: PulseEvent) {
  const date = earliestScheduleDate(e.scheduleDates);
  return new Date(date ?? e.createdAt);
}

/** "Recentes": upcoming events soonest-first, then past events
 * most-recent-first — what's coming up next is always on top. */
function byRecent(events: PulseEvent[]): PulseEvent[] {
  const now = Date.now();
  return [...events].sort((a, b) => {
    const aTime = startTime(a).getTime();
    const bTime = startTime(b).getTime();
    const aUpcoming = aTime >= now;
    const bUpcoming = bTime >= now;
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
    const diff = aTime - bTime;
    return aUpcoming ? diff : -diff;
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.events" });
  return buildMetadata({
    locale: locale as Locale,
    path: "/eventos",
    title: t("title"),
    description: t("description"),
  });
}

interface EventsPageProps {
  params: Promise<{ locale: string }>;
}

/** Whether the event has a date still to come (today counts). */
function isUpcoming(e: PulseEvent) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return e.scheduleDates.some((d) => new Date(d.date).getTime() >= today.getTime());
}

/** Small section heading with the red underline used across the site. */
function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="inline-block border-b-2 border-brand-red pb-1 text-brand-navy">
      <span className="block font-body text-2xl leading-none font-bold tracking-tight uppercase sm:text-4xl">
        {children}
      </span>
    </h2>
  );
}

/**
 * Eventos, its own page (client 2026-12-14 — the home page no longer lists
 * events or the gallery): banner + a word on Media Craft's event work, the
 * events with an edition still to come, then the past events (with the
 * category/year filters, as before). Photos have their own page, /galeria.
 */
export default async function EventsPage({ params }: EventsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, tNav] = await Promise.all([getTranslations("events"), getTranslations("nav")]);
  const { events, usedFallback } = await getPublicEvents({});
  const placements = await getEventPlacements(events.map((e) => e.id));
  const items = byRecent(events).map((event) => {
    const placement = placements.get(event.id);
    return {
      // the admin's cover wins, same as on the home page
      event: placement?.coverImageUrl ? { ...event, coverUrl: placement.coverImageUrl } : event,
      year: startTime(event).getFullYear(),
      channels: placement?.channels ?? null,
      category: placement?.category ?? ("evento" as const),
    };
  });

  // Coming up: corporate events (the "evento" category) with a date ahead,
  // soonest first. Everything else is a past event.
  const upcoming = items
    .filter((i) => i.category === "evento" && isUpcoming(i.event))
    .sort((a, b) => startTime(a.event).getTime() - startTime(b.event).getTime());
  const upcomingIds = new Set(upcoming.map((i) => i.event.id));
  const past = items.filter((i) => !upcomingIds.has(i.event.id));
  const tShow = await getTranslations("showcase");
  const intro = (tShow.raw("pillarDescriptions") as string[])[2] ?? "";

  // Filter options: the last four years, plus any other year an event
  // actually falls in — newest first.
  const thisYear = new Date().getFullYear();
  const years = [
    ...new Set([thisYear, thisYear - 1, thisYear - 2, thisYear - 3, ...past.map((i) => i.year)]),
  ].sort((a, b) => b - a);

  return (
    <div className="bg-white">
      <div className="mx-auto max-w-container px-6 pt-5 pb-14 sm:pt-6 sm:pb-20 lg:px-10">
        <JsonLd data={breadcrumbSchema(locale as Locale, [{ name: tNav("events"), path: "/eventos" }])} />
        <EventsBanner />
        {usedFallback && (
          <p className="mt-6 rounded-brand border border-line bg-paper-2 px-4 py-3 text-sm text-slate">
            {t("offline")}
          </p>
        )}
        {intro && (
          <p className="mt-6 max-w-4xl font-body text-sm leading-relaxed text-brand-navy/90 sm:mt-8 sm:text-base">
            {intro}
          </p>
        )}

        {upcoming.length > 0 && (
          <section id="proximos" className="mt-10 scroll-mt-24 sm:mt-14">
            <SectionTitle>{t("upcomingTitle")}</SectionTitle>
            <ul className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
              {upcoming.map(({ event }) => (
                <li key={event.id}>
                  <EventTile event={event} tone="red" />
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="passados" className="mt-6 scroll-mt-24 sm:mt-8">
          <AllEvents items={past} years={years} title={t("pastTitle")} />
        </section>
      </div>
    </div>
  );
}
