/** A document the admin uploads for an event ("Visual do Evento"), shown
 * next to Pulse's own materials under Galeria → Documentos. */
export interface ExtraDocument {
  title: string;
  /** Public Storage URL of the PDF. */
  url: string;
}

/** Whatever came out of the `extra_documents` jsonb column → a clean list. */
export function parseExtraDocuments(value: unknown): ExtraDocument[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((d) =>
    d && typeof d === "object" && typeof d.url === "string" && /^https?:\/\//.test(d.url)
      ? [{ title: typeof d.title === "string" && d.title.trim() ? d.title.trim() : "Documento", url: d.url }]
      : [],
  );
}

/** Concept note for the site language the visitor is reading: only that
 * language's own version — none uploaded for it, no button (client
 * 2026-12-22: "se não tiver o conceptual, o botão não deve aparecer"). */
export function conceptNoteFor(
  locale: string,
  notes: { pt: string | null; en: string | null; fr: string | null },
): string | null {
  return (locale === "en" ? notes.en : locale === "fr" ? notes.fr : notes.pt) ?? null;
}
