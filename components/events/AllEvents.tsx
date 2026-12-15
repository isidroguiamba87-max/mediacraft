"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeftRight } from "lucide-react";
import { EventTile } from "@/components/events/EventTile";
import { PillDropdown } from "@/components/ui/PillDropdown";
import type { EventCategory } from "@/lib/supabase/eventOverrides";
import type { PulseEvent } from "@/lib/pulse/types";
import { cn } from "@/lib/utils";

export interface AllEventsItem {
  event: PulseEvent;
  year: number;
  channels: string | null;
  category: EventCategory;
}

const CATEGORIES = [
  { id: "evento", key: "events", tone: "red", dot: "bg-brand-red", line: "border-brand-red", fill: "border-brand-red bg-brand-red", outline: "border-brand-red text-brand-red" },
  { id: "comunicacao", key: "communication", tone: "gold", dot: "bg-[#D4962B]", line: "border-[#D4962B]", fill: "border-[#D4962B] bg-[#D4962B]", outline: "border-[#D4962B] text-[#D4962B]" },
  { id: "reputacao", key: "reputation", tone: "navy", dot: "bg-brand-navy", line: "border-brand-navy", fill: "border-brand-navy bg-brand-navy", outline: "border-brand-navy text-brand-navy" },
] as const;

/** The filter's options. Comunicação and Reputação share one (client
 * 2026-12-15); each card still carries its own category's badge. */
const FILTERS = [
  { ...CATEGORIES[0], id: "eventos", categories: ["evento"] },
  { ...CATEGORIES[1], id: "comunicacao-reputacao", categories: ["comunicacao", "reputacao"] },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];

/** The whole list on /eventos. One category filter (client design 2026-12-03)
 * rules both groups, upcoming and past: the category comes from the admin's
 * "Visual do Evento", the group only from the event's date (client
 * 2026-12-15). Title, underline and filter take the chosen category's colour.
 * Both lists arrive already sorted; the year filter is for past events. */
export function AllEvents({
  upcoming,
  past,
  years,
}: {
  upcoming: AllEventsItem[];
  past: AllEventsItem[];
  years: number[];
}) {
  const t = useTranslations("events");
  const [filter, setFilter] = useState<FilterId | "">("");
  const [year, setYear] = useState("");

  // The hero's "Explorar …" button lands here as /eventos?categoria=<id>,
  // opening on that category. Read after mount so the server HTML stays the
  // same for every visitor.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("categoria");
    const match = FILTERS.find((f) => f.categories.some((c) => c === wanted));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off sync from the URL
    if (match) setFilter(match.id);
  }, []);

  const current = FILTERS.find((f) => f.id === filter);

  // what the phone's switch button goes to: Todos → each category → Todos
  const next = FILTERS[current ? FILTERS.indexOf(current) + 1 : 0] as (typeof FILTERS)[number] | undefined;

  const inCategory = (i: AllEventsItem) => !current || current.categories.some((c) => c === i.category);
  const shownUpcoming = upcoming.filter(inCategory);
  const categoryPast = past.filter(inCategory);
  const shownPast = categoryPast.filter((i) => !year || String(i.year) === year);

  const grid = (list: AllEventsItem[]) => (
    <ul className="mt-5 grid grid-cols-1 gap-6 sm:mt-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
      {list.map(({ event, channels, category: id }) => {
        const c = CATEGORIES.find((x) => x.id === id) ?? CATEGORIES[0];
        return (
          <li key={event.id}>
            <EventTile
              event={event}
              caption={c.key === "communication" ? channels : undefined}
              tone={c.tone}
              badge={t(`categories.${c.key}`)}
            />
          </li>
        );
      })}
    </ul>
  );
  const groupTitle = "font-body text-xl leading-tight font-bold tracking-tight text-brand-navy uppercase sm:text-2xl";

  const pill = (active: boolean, fill: string) =>
    cn(
      "inline-flex items-center gap-2 rounded-full border px-4 py-1.5 font-body text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red",
      active
        ? `${fill} text-white`
        : "border-brand-navy bg-white text-brand-navy hover:border-brand-red hover:text-brand-red",
    );

  return (
    <div className="mt-8 sm:mt-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className={cn("inline-block border-b-2 pb-1 text-brand-navy", current?.line ?? "border-brand-red")}>
          <span className="block font-body text-2xl leading-none font-bold tracking-tight uppercase sm:text-4xl">
            {!current
              ? t("title")
              : current.id === "eventos"
                ? t("groupTitles.events")
                : t("filters.communicationReputation")}
          </span>
        </h2>
        <div className="flex max-w-full items-center gap-2 sm:gap-3">
          {/* Phones: one switch button, as on the home page, instead of the
              row of pills (client 2026-12-03) */}
          <button
            type="button"
            onClick={() => {
              setFilter(next?.id ?? "");
              setYear("");
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border-2 bg-white px-3 py-1 font-body text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red sm:hidden",
              next?.outline ?? CATEGORIES[0].outline,
            )}
          >
            <ArrowLeftRight aria-hidden className="h-4 w-4" strokeWidth={2.5} />
            {!next
              ? t("filters.all")
              : next.id === "eventos"
                ? t("groupShort.events")
                : t("filters.communicationReputation")}
          </button>
        </div>
      </div>

      <div role="group" aria-label={t("filters.category")} className="mt-5 hidden flex-wrap gap-3 sm:flex">
        <button
          type="button"
          aria-pressed={!filter}
          onClick={() => {
            setFilter("");
            setYear("");
          }}
          className={pill(!filter, CATEGORIES[0].fill)}
        >
          {t("filters.all")}
        </button>
        {FILTERS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={filter === c.id}
            onClick={() => {
              setFilter(c.id);
              setYear("");
            }}
            className={pill(filter === c.id, c.fill)}
          >
            <span aria-hidden className={cn("h-2.5 w-2.5 rounded-full", filter === c.id ? "bg-white" : c.dot)} />
            {c.id === "eventos" ? t("categories.events") : t("filters.communicationReputation")}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {shownUpcoming.length > 0 && (
          <section className="mt-8 sm:mt-10">
            <h3 className={groupTitle}>{t("upcomingTitle")}</h3>
            {grid(shownUpcoming)}
          </section>
        )}

        {categoryPast.length > 0 && (
          <section className="mt-10 sm:mt-14">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className={groupTitle}>{t("pastTitle")}</h3>
              <PillDropdown
                ariaLabel={t("filters.label")}
                size="md"
                value={year}
                onChange={setYear}
                tone={current?.tone ?? "red"}
                options={[
                  { value: "", label: t("filters.recent") },
                  ...years.map((y) => ({ value: String(y), label: String(y) })),
                ]}
              />
            </div>
            {shownPast.length > 0 ? grid(shownPast) : <p className="mt-6 text-sm text-slate">{t("empty")}</p>}
          </section>
        )}

        {shownUpcoming.length === 0 && categoryPast.length === 0 && (
          <p className="mt-8 text-sm text-slate">{t("empty")}</p>
        )}
      </div>
    </div>
  );
}
