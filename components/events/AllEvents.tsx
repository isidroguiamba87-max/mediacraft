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

/** Every event whatever its category, filtered by category pill and year
 * (client design 2026-12-03). Title, underline and filter take the colour of
 * the chosen category. `items` come already in "Recentes" order. */
export function AllEvents({
  items,
  years,
  title,
}: {
  items: AllEventsItem[];
  years: number[];
  /** Heading while "Todos" is picked (defaults to "Todos os eventos"). */
  title?: string;
}) {
  const t = useTranslations("events");
  const [category, setCategory] = useState<EventCategory | "">("");
  const [year, setYear] = useState("");

  // The hero's "Explorar …" button lands here as /eventos?categoria=<id>,
  // opening on that category. Read after mount so the server HTML stays the
  // same for every visitor.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("categoria");
    const match = CATEGORIES.find((c) => c.id === wanted);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off sync from the URL
    if (match) setCategory(match.id);
  }, []);

  const current = CATEGORIES.find((c) => c.id === category);

  // what the phone's switch button goes to: Todos → each category → Todos
  const next = CATEGORIES[current ? CATEGORIES.indexOf(current) + 1 : 0] as (typeof CATEGORIES)[number] | undefined;

  const shown = items.filter(
    (i) => (!category || i.category === category) && (!year || String(i.year) === year),
  );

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
              ? (title ?? t("title"))
              : current.key === "reputation"
                ? t("categories.reputation")
                : t(`groupTitles.${current.key}`)}
          </span>
        </h2>
        <div className="flex max-w-full items-center gap-2 sm:gap-3">
          {/* Phones: one switch button, as on the home page, instead of the
              row of pills (client 2026-12-03) */}
          <button
            type="button"
            onClick={() => {
              setCategory(next?.id ?? "");
              setYear("");
            }}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border-2 bg-white px-3 py-1 font-body text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red sm:hidden",
              next?.outline ?? CATEGORIES[0].outline,
            )}
          >
            <ArrowLeftRight aria-hidden className="h-4 w-4" strokeWidth={2.5} />
            {next ? t(`groupShort.${next.key}`) : t("filters.all")}
          </button>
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
      </div>

      <div role="group" aria-label={t("filters.category")} className="mt-5 hidden flex-wrap gap-3 sm:flex">
        <button
          type="button"
          aria-pressed={!category}
          onClick={() => {
            setCategory("");
            setYear("");
          }}
          className={pill(!category, CATEGORIES[0].fill)}
        >
          {t("filters.all")}
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-pressed={category === c.id}
            onClick={() => {
              setCategory(c.id);
              setYear("");
            }}
            className={pill(category === c.id, c.fill)}
          >
            <span aria-hidden className={cn("h-2.5 w-2.5 rounded-full", category === c.id ? "bg-white" : c.dot)} />
            {t(`categories.${c.key}`)}
          </button>
        ))}
      </div>

      <div aria-live="polite">
        {shown.length > 0 ? (
          <ul className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
            {shown.map(({ event, channels, category: id }) => {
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
        ) : (
          <p className="mt-8 text-sm text-slate">{t("empty")}</p>
        )}
      </div>
    </div>
  );
}
