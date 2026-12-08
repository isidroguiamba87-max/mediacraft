"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Clock, MapPin } from "lucide-react";
import { Link } from "@/config/i18n";
import { cn, intlLocale, speakerRole, stripHtml } from "@/lib/utils";
import { usePageLoadSeed } from "@/hooks/usePageLoadSeed";
import { Avatar } from "./Program";
import { SpeakerButton } from "./SpeakerButton";
import { speakerSlug, type DayGroup, type Panel } from "@/lib/pulse/panels";
import {
  FOCUS_SESSION_EVENT,
  clearPendingSessionFocus,
  peekPendingSessionFocus,
} from "@/lib/events/liveSession";

/** Every session a speaker is on, keyed by `speakerSlug(name, company)` —
 * built once in Program.tsx (buildSpeakerDirectory) and threaded down
 * here so clicking a speaker on any session card opens the same popup
 * PanelPosters already has, listing every session they're on, not just
 * the one card they were clicked from (2026-11-17: "podes fazer ser
 * possível... clicar em um orador e mostrar as informações"). */
type SessionsBySlug = Map<string, { label: string; title: string }[]>;

/** "24" / "QUI" / "OUT" from an ISO date — parsed at noon UTC so no local
 * timezone can roll it back a day (the classic `new Date("2026-10-24")`
 * footgun). Mirrors the day-pill layout from the reference "Agenda"
 * project the user pointed at (2026-10-31): big date number + weekday +
 * month, not just a plain "Dia 1" button. */
function dayLabelParts(date: string, locale: string) {
  const d = Date.parse(`${date}T12:00:00Z`);
  const clean = (s: string) => s.replace(".", "").toUpperCase();
  return {
    num: date.slice(8, 10),
    weekday: clean(
      new Intl.DateTimeFormat(intlLocale(locale), {
        weekday: "short",
        timeZone: "UTC",
      }).format(d),
    ),
    month: clean(
      new Intl.DateTimeFormat(intlLocale(locale), {
        month: "short",
        timeZone: "UTC",
      }).format(d),
    ),
  };
}

/** "{count} sessões · Room A · Room B" — total sessions across every
 * section that day, plus the distinct room names actually used (derived
 * from `panel.rooms`, same data the per-item location pill already shows,
 * just deduplicated and rolled up to the day level). */
function daySummary(
  day: DayGroup,
  t: ReturnType<typeof useTranslations>,
): string | null {
  const panels = day.sections.flatMap((s) => s.panels);
  if (panels.length === 0) return null;
  const venues = [
    ...new Set(panels.flatMap((p) => p.rooms.map((r) => r.title))),
  ];
  return [t("programMoments", { count: panels.length }), ...venues].join(" · ");
}

/**
 * When the program spans more than one day, each day gets its own big
 * date-pill tab — pick "24" and only that day's sections/sessions show,
 * pick "25" and it swaps to that day's instead. A single-day program (or
 * one with no usable dates at all) skips the tabs entirely, same as
 * before this existed.
 *
 * Within a day, sessions render as a connected vertical timeline (time on
 * the left, a line+dot rail, the session card on the right) instead of a
 * grid of disconnected cards — the organization style from the reference
 * "Agenda" project (2026-10-31: "a imagem ilustra como deve estar
 * organizado o programa do evento"). Each session still links to its own
 * detail page (where the per-panel rating lives), just restyled.
 */
export function ProgramDayTabs({
  eventId,
  days,
  sessionsBySlug,
  eventTitle,
  logoUrl,
}: {
  eventId: string;
  days: DayGroup[];
  sessionsBySlug: SessionsBySlug;
  eventTitle: string;
  logoUrl: string | null;
}) {
  const t = useTranslations("eventTabs");
  const locale = useLocale();
  const [activeIdx, setActiveIdx] = useState(0);
  // A session the event cover asked us to show ("Agora" card, 2026-11-17):
  // switch to its day, scroll to it, and highlight it for a few seconds.
  const [focusKey, setFocusKey] = useState<string | null>(null);

  useEffect(() => {
    function focus(key: string) {
      clearPendingSessionFocus();
      const dayIdx = days.findIndex((d) =>
        d.sections.some((sec) => sec.panels.some((p) => p.key === key)),
      );
      if (dayIdx < 0) return;
      setActiveIdx(dayIdx);
      setFocusKey(key);
    }
    const onFocus = (e: Event) => focus((e as CustomEvent<string>).detail);
    // a request made before this tab was open
    const pending = peekPendingSessionFocus();
    const first = pending ? setTimeout(() => focus(pending), 0) : undefined;
    window.addEventListener(FOCUS_SESSION_EVENT, onFocus);
    return () => {
      clearTimeout(first);
      window.removeEventListener(FOCUS_SESSION_EVENT, onFocus);
    };
  }, [days]);

  useEffect(() => {
    if (!focusKey) return;
    const scroll = setTimeout(() => {
      document
        .getElementById(`sessao-${focusKey}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 120);
    const clear = setTimeout(() => setFocusKey(null), 4500);
    return () => {
      clearTimeout(scroll);
      clearTimeout(clear);
    };
  }, [focusKey]);

  // `Date.now()` returns a different value on every call, which makes a
  // bare `useSyncExternalStore` read of it violate React's "getSnapshot
  // must be cacheable" contract (confirmed live: "The result of
  // getSnapshot should be cached to avoid an infinite loop"). Reusing the
  // project's existing `usePageLoadSeed` (`performance.timeOrigin`, stable
  // for the whole page's lifetime) is day-granularity-accurate enough for
  // the "today" badge and sidesteps that entirely — same reasoning that
  // hook was already built for (ShowcaseHero/ServicesOrbit). Server
  // snapshot is 0, so nothing is ever marked "today" during SSR; the real
  // value lands on the client's first paint.
  const nowMs = usePageLoadSeed();
  const todayKey = nowMs > 0 ? new Date(nowMs).toISOString().slice(0, 10) : "";

  const multiDay = days.length > 1;
  const day = days[activeIdx] ?? days[0];

  return (
    <div className="flex flex-col gap-8">
      {multiDay && (
        <div
          role="tablist"
          aria-label={t("program")}
          className="flex flex-wrap gap-2.5"
        >
          {days.map((d, i) => {
            const active = activeIdx === i;
            const parts = d.date ? dayLabelParts(d.date, locale) : null;
            const isToday = !!d.date && d.date === todayKey;
            return (
              <button
                key={d.date ?? i}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIdx(i)}
                className={cn(
                  "relative flex items-center gap-2 rounded-full border px-3.5 py-2 text-left transition-colors",
                  active
                    ? "border-brand-red bg-brand-navy shadow-brand"
                    : "border-line bg-paper hover:border-brand-red/40",
                )}
              >
                {parts ? (
                  <>
                    <span
                      className={cn(
                        "font-display text-xl leading-none font-bold tabular-nums",
                        active ? "text-white" : "text-brand-navy",
                      )}
                    >
                      {parts.num}
                    </span>
                    <span className="flex flex-col leading-tight">
                      <span
                        className={cn(
                          "font-mono text-[9px] font-semibold tracking-[0.12em] text-brand-red uppercase",
                        )}
                      >
                        {parts.weekday}
                      </span>
                      <span
                        className={cn(
                          "text-[11px]",
                          active ? "text-white/60" : "text-slate",
                        )}
                      >
                        {parts.month}
                      </span>
                    </span>
                  </>
                ) : (
                  <span
                    className={cn(
                      "text-sm font-semibold",
                      active ? "text-white" : "text-ink",
                    )}
                  >
                    {t("programDay", { n: i + 1 })}
                  </span>
                )}
                {isToday && (
                  <span className="absolute -top-2 right-2 rounded-full bg-brand-red px-2 py-0.5 text-[9px] font-bold tracking-wide text-white uppercase shadow">
                    {t("programToday")}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* "{count} sessões · venue1 · venue2" — only what's actually
       * derivable from this day's own panels (room titles), nothing
       * invented (no theme/title field exists on a Pulse day). */}
      {daySummary(day, t) && (
        <p className="text-sm text-slate">{daySummary(day, t)}</p>
      )}

      {day.sections.map((section, si) => (
        <ProgramSection
          key={`${section.title}-${si}`}
          eventId={eventId}
          section={section}
          focusKey={focusKey}
          sessionsBySlug={sessionsBySlug}
          eventTitle={eventTitle}
          logoUrl={logoUrl}
        />
      ))}
    </div>
  );
}

/** Morning / afternoon / evening, from when the block starts. */
function dayPeriod(
  panels: Panel[],
): "programMorning" | "programAfternoon" | "programEvening" | null {
  const from = panels
    .map((p) => p.timeFrom)
    .filter(Boolean)
    .sort()[0];
  const hour = from ? Number(from.slice(0, 2)) : NaN;
  if (Number.isNaN(hour)) return null;
  return hour < 12
    ? "programMorning"
    : hour < 18
      ? "programAfternoon"
      : "programEvening";
}

/** "08:00 – 12:10" from the first start and the last end of a block. */
function blockTimes(panels: Panel[]): string | null {
  const from = panels
    .map((p) => p.timeFrom)
    .filter(Boolean)
    .sort()[0];
  const to = panels
    .map((p) => p.timeTo)
    .filter(Boolean)
    .sort()
    .at(-1);
  if (!from) return null;
  return to && to !== from ? `${from} – ${to}` : from;
}

/**
 * One Pulse section as a block (client 2026-12-08, from the reference
 * agenda): the section's title once, on top, with time-range and venue
 * chips; its sessions below as a timeline — no longer repeating the
 * section name as a pill on every single session.
 */
function ProgramSection({
  eventId,
  section,
  focusKey,
  sessionsBySlug,
  eventTitle,
  logoUrl,
}: {
  eventId: string;
  section: { title: string; panels: Panel[] };
  focusKey: string | null;
  sessionsBySlug: SessionsBySlug;
  eventTitle: string;
  logoUrl: string | null;
}) {
  const t = useTranslations("eventTabs");
  // in clock order (Pulse returns them in creation order)
  const panels = [...section.panels].sort((a, b) =>
    (a.timeFrom || "99").localeCompare(b.timeFrom || "99"),
  );
  const times = blockTimes(panels);
  const period = dayPeriod(panels);
  const rooms = [
    ...new Set(panels.flatMap((p) => p.rooms.map((r) => r.title))),
  ];
  // the venue goes on the header when the whole block shares it
  const sharedRoom = rooms.length === 1;
  const chip =
    "inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-paper-2/60 px-3 py-1.5 text-xs text-ink sm:text-sm";

  return (
    <section className="relative overflow-hidden rounded-[1.25rem] border border-line bg-paper shadow-[0_2px_14px_rgba(0,27,50,0.05)]">
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1 bg-brand-red"
      />

      <header className="border-b border-line px-5 pt-5 pb-4 sm:px-7 sm:pt-6 sm:pb-5">
        <p className="font-mono text-[10px] font-semibold tracking-[0.18em] text-brand-red uppercase sm:text-[11px]">
          {[
            period ? t(period) : null,
            t("programMoments", { count: panels.length }),
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
        {section.title && (
          <h3 className="mt-1.5 font-display text-xl leading-tight text-brand-navy [overflow-wrap:anywhere] sm:text-2xl lg:text-[1.75rem]">
            {section.title}
          </h3>
        )}
        {(times || (sharedRoom && rooms[0])) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {times && (
              <span className={chip}>
                <Clock
                  aria-hidden
                  size={14}
                  className="shrink-0 text-brand-red"
                />
                <strong className="font-semibold tabular-nums">{times}</strong>
              </span>
            )}
            {sharedRoom && rooms[0] && (
              <span className={chip}>
                <MapPin
                  aria-hidden
                  size={14}
                  className="shrink-0 text-brand-red"
                />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  {rooms[0]}
                </span>
              </span>
            )}
          </div>
        )}
      </header>

      <ol className="flex flex-col px-3 pt-4 pb-2 sm:px-6 sm:pt-5">
        {panels.map((panel, i) => (
          <ProgramItem
            key={panel.key}
            eventId={eventId}
            panel={panel}
            last={i === panels.length - 1}
            showRoom={!sharedRoom}
            highlighted={panel.key === focusKey}
            sessionsBySlug={sessionsBySlug}
            eventTitle={eventTitle}
            logoUrl={logoUrl}
          />
        ))}
      </ol>
    </section>
  );
}

function ProgramItem({
  eventId,
  panel,
  last,
  showRoom,
  highlighted = false,
  sessionsBySlug,
  eventTitle,
  logoUrl,
}: {
  eventId: string;
  panel: Panel;
  last: boolean;
  showRoom: boolean;
  highlighted?: boolean;
  sessionsBySlug: SessionsBySlug;
  eventTitle: string;
  logoUrl: string | null;
}) {
  const overflow = panel.speakers.length - 4;
  const description = panel.description
    ? stripHtml(panel.description, 220)
    : "";

  return (
    <li
      id={`sessao-${panel.key}`}
      className="grid scroll-mt-24 grid-cols-[2.75rem_1.25rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[3.5rem_1.5rem_minmax(0,1fr)] sm:gap-x-3"
    >
      {/* time */}
      <div className="pt-3 text-right tabular-nums">
        {panel.timeFrom && (
          <p className="text-sm leading-none font-bold text-brand-navy sm:text-base">
            {panel.timeFrom}
          </p>
        )}
        {panel.timeTo && (
          <p className="mt-1 text-[11px] text-slate">{panel.timeTo}</p>
        )}
      </div>

      {/* timeline rail */}
      <div className="relative flex justify-center">
        <span
          className={cn(
            "absolute top-0 w-px bg-line",
            last ? "h-4" : "bottom-0",
          )}
          aria-hidden
        />
        <span
          className="relative z-10 mt-3 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-brand-red bg-paper"
          aria-hidden
        >
          <Check size={9} strokeWidth={3} className="text-brand-red" />
        </span>
      </div>

      {/* session */}
      <div className="min-w-0 pb-3">
        <Link
          href={`/eventos/${eventId}/paineis/${panel.key}`}
          className={cn(
            "block rounded-xl px-3 py-2.5 transition-all duration-500 hover:bg-paper-2 sm:px-4 sm:py-3",
            highlighted &&
              "bg-brand-red/5 shadow-[0_0_0_4px_rgba(191,38,46,0.15)] ring-1 ring-brand-red",
          )}
        >
          <p className="text-[15px] leading-snug font-semibold text-brand-navy [overflow-wrap:anywhere] sm:text-base">
            {panel.title}
          </p>
          {description && (
            <p className="mt-1 line-clamp-3 text-[13px] leading-relaxed text-slate [overflow-wrap:anywhere] sm:text-sm">
              {description}
            </p>
          )}
          {showRoom && panel.rooms.length > 0 && (
            <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-slate sm:text-xs">
              <MapPin size={12} className="mt-px shrink-0 text-brand-red" />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {panel.rooms.map((r) => r.title).join(" · ")}
              </span>
            </p>
          )}

          {panel.speakers.length === 1 ? (
            <SingleSpeakerRow
              speaker={panel.speakers[0]!}
              sessionsBySlug={sessionsBySlug}
              eventTitle={eventTitle}
              logoUrl={logoUrl}
            />
          ) : (
            panel.speakers.length > 1 && (
              <div className="mt-3 flex -space-x-2.5">
                {panel.speakers.slice(0, 4).map((sp, i) => {
                  const slug = speakerSlug(sp.name, sp.company);
                  return (
                    <SpeakerButton
                      key={i}
                      className="rounded-full"
                      speaker={{
                        slug,
                        name: sp.name,
                        role: [sp.occupation, sp.company]
                          .filter(Boolean)
                          .join(", "),
                        occupation: sp.occupation || undefined,
                        company: sp.company || undefined,
                        photoUrl: sp.photoUrl,
                      }}
                      sessions={sessionsBySlug.get(slug) ?? []}
                      eventTitle={eventTitle}
                      logoUrl={logoUrl}
                    >
                      <Avatar
                        photoUrl={sp.photoUrl}
                        name={sp.name}
                        size={32}
                        ring
                      />
                    </SpeakerButton>
                  );
                })}
                {overflow > 0 && (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-paper bg-brand-navy font-mono text-[10px] text-white">
                    +{overflow}
                  </span>
                )}
              </div>
            )
          )}
        </Link>
      </div>
    </li>
  );
}

function SingleSpeakerRow({
  speaker,
  sessionsBySlug,
  eventTitle,
  logoUrl,
}: {
  speaker: Panel["speakers"][number];
  sessionsBySlug: SessionsBySlug;
  eventTitle: string;
  logoUrl: string | null;
}) {
  const role = speakerRole(speaker.occupation, speaker.company);
  const slug = speakerSlug(speaker.name, speaker.company);
  return (
    <SpeakerButton
      className="mt-3 flex w-full max-w-full min-w-0 items-center gap-2.5 text-left"
      speaker={{
        slug,
        name: speaker.name,
        role: [speaker.occupation, speaker.company].filter(Boolean).join(", "),
        occupation: speaker.occupation || undefined,
        company: speaker.company || undefined,
        photoUrl: speaker.photoUrl,
      }}
      sessions={sessionsBySlug.get(slug) ?? []}
      eventTitle={eventTitle}
      logoUrl={logoUrl}
    >
      <span className="shrink-0">
        <Avatar photoUrl={speaker.photoUrl} name={speaker.name} size={32} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug font-semibold [overflow-wrap:anywhere] text-ink">
          {speaker.name}
        </p>
        {role && (
          <p className="mt-0.5 text-[11px] leading-snug [overflow-wrap:anywhere] text-slate">
            {role}
          </p>
        )}
      </div>
    </SpeakerButton>
  );
}
