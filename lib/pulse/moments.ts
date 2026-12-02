import type { PulseEventSection } from "./types";

export interface MomentGroup {
  /** "Dia 1 · 04/12 — Section title". */
  label: string;
  /** `value` is stored on the photo and shown on the site. */
  moments: { value: string; label: string }[];
}

/** The date most of the section's sessions have — one mistyped session date
 * in Pulse must not move or split the day. */
function mainDate(section: PulseEventSection): string {
  const counts = new Map<string, number>();
  for (const s of section.sessions) {
    const day = s.date?.slice(0, 10);
    if (day) counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

/**
 * An event's moments for filing gallery photos (client 2026-12-02): every
 * session of the Pulse programme, grouped by section/day and in time order,
 * plus each section as a whole. Names repeated on another day ("Intervalo
 * para Almoço", two sections with one title) get "(Dia N)" so they stay apart.
 */
export function eventMomentGroups(sections: PulseEventSection[]): MomentGroup[] {
  const dates = sections.map(mainDate);
  const days = [...new Set(dates.filter(Boolean))].sort();
  const dayName = (i: number) => `Dia ${dates[i] ? days.indexOf(dates[i]) + 1 : i + 1}`;

  // how many sections use each name (repeats inside one section are the same moment)
  const uses = new Map<string, number>();
  for (const sec of sections) {
    const names = new Set([sec.title, ...sec.sessions.map((s) => s.title)].map((n) => n?.trim()).filter(Boolean));
    for (const n of names) uses.set(n, (uses.get(n) ?? 0) + 1);
  }
  const unique = (name: string, i: number) => ((uses.get(name) ?? 0) > 1 ? `${name} (${dayName(i)})` : name);

  const seen = new Set<string>();
  return sections
    .map((sec, i) => {
      const title = sec.title?.trim() ?? "";
      const [, month, day] = dates[i].split("-");
      const all = [
        ...(title ? [{ value: unique(title, i), label: `${dayName(i)} — geral` }] : []),
        ...[...sec.sessions]
          .sort((a, b) => (a.timeFrom ?? "").localeCompare(b.timeFrom ?? ""))
          .filter((s) => s.title?.trim())
          .map((s) => ({
            value: unique(s.title.trim(), i),
            label: [s.timeFrom, s.title.trim()].filter(Boolean).join(" · "),
          })),
      ];
      const moments = all.filter((m) => !seen.has(m.value) && seen.add(m.value));
      const when = day ? `${dayName(i)} · ${day}/${month}` : dayName(i);
      return { label: title ? `${when} — ${title}` : when, moments };
    })
    .filter((g) => g.moments.length > 0);
}

/** Every moment's stored name, in programme order. */
export const eventMomentOrder = (sections: PulseEventSection[]): string[] =>
  eventMomentGroups(sections).flatMap((g) => g.moments.map((m) => m.value));
