"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeftRight } from "lucide-react";
import { PillDropdown } from "@/components/ui/PillDropdown";
import { EventTile } from "@/components/events/EventTile";
import type { PulseEvent } from "@/lib/pulse/types";
import { cn } from "@/lib/utils";

type Item = { event: PulseEvent; year: number; channels?: string | null };
type Mode = "events" | "reputation" | "communication";
type Tone = "red" | "gold" | "navy";

const MODE_ORDER: Mode[] = ["events", "reputation", "communication"];
const MODE_TONE: Record<Mode, Tone> = {
  events: "red",
  reputation: "red",
  communication: "gold",
};
const TONE_BORDER: Record<Tone, string> = {
  red: "border-brand-red",
  navy: "border-brand-navy",
  gold: "border-[#D4962B]",
};
const TONE_PILL: Record<Tone, string> = {
  red: "border-brand-red text-brand-red hover:bg-brand-red hover:text-white focus-visible:outline-brand-red",
  navy: "border-brand-navy text-brand-navy hover:bg-brand-navy hover:text-white focus-visible:outline-brand-navy",
  gold: "border-[#D4962B] text-[#D4962B] hover:bg-[#D4962B] hover:text-white focus-visible:outline-[#D4962B]",
};

/**
 * #eventos on the one-page home: one grid with a switch button that cycles
 * Eventos → Reputação → Comunicação (2026-11-29: back to a single
 * switchable section per client feedback — the three permanently stacked
 * blocks tried first were rejected, and the title was too large; this
 * restores the original cycling switch, now with a third mode, and a
 * smaller title).
 */
export function HomeEventsGrid({
  events,
  years,
  reputation,
  reputationYears,
  communication,
  communicationYears,
}: {
  /** Already in "Recentes" order, each with its start year. */
  events: Item[];
  years: number[];
  reputation: Item[];
  reputationYears: number[];
  communication: Item[];
  communicationYears: number[];
}) {
  const t = useTranslations("events");
  const [mode, setMode] = useState<Mode>("events");
  const [year, setYear] = useState("");

  const byMode: Record<Mode, { items: Item[]; years: number[] }> = {
    events: { items: events, years },
    reputation: { items: reputation, years: reputationYears },
    communication: { items: communication, years: communicationYears },
  };
  const { items, years: listYears } = byMode[mode];
  const tone = MODE_TONE[mode];
  const nameOnly = mode === "reputation";
  const showChannels = mode === "communication";
  const shown = year ? items.filter((e) => String(e.year) === year) : items;

  const nextMode = MODE_ORDER[(MODE_ORDER.indexOf(mode) + 1) % MODE_ORDER.length];
  const nextTone = MODE_TONE[nextMode];

  const switchTo = (next: Mode) => {
    setMode(next);
    setYear("");
  };

  return (
    <div className="mx-auto w-full max-w-container px-6 py-6 sm:py-8 lg:px-10">
      <div className="flex flex-wrap items-center justify-between gap-6">
        <h2
          aria-live="polite"
          className={cn("inline-block border-b-2 pb-0.5 text-brand-navy", TONE_BORDER[tone])}
        >
          <span className="font-body text-2xl leading-none font-bold tracking-tight uppercase sm:text-3xl">
            {t(`groupTitles.${mode}`)}
          </span>
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => switchTo(nextMode)}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border-2 bg-white px-5 py-1 font-body text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
              TONE_PILL[nextTone],
            )}
          >
            <ArrowLeftRight aria-hidden className="h-4 w-4" strokeWidth={2.5} />
            {t(`groupShort.${nextMode}`)}
          </button>
          <PillDropdown
            key={mode}
            ariaLabel={t("filters.label")}
            value={year}
            onChange={setYear}
            tone={tone}
            options={[
              { value: "", label: t("filters.recent") },
              ...listYears.map((y) => ({ value: String(y), label: String(y) })),
            ]}
          />
        </div>
      </div>

      {shown.length > 0 ? (
        <ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-8 sm:mt-8 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-3">
          {shown.map(({ event, channels }) => (
            <li key={event.id}>
              <EventTile event={event} caption={showChannels ? channels : undefined} tone={tone} nameOnly={nameOnly} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-sm text-slate">{t("empty")}</p>
      )}
    </div>
  );
}
