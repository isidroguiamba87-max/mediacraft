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

/** Concept note to offer in a given site language: that language's own
 * version, else another one that exists (English before Portuguese for a
 * non-Portuguese visitor). */
export function conceptNoteFor(
  locale: string,
  notes: { pt: string | null; en: string | null; fr: string | null },
): string | null {
  const order = locale === "en" ? ["en", "pt", "fr"] : locale === "fr" ? ["fr", "en", "pt"] : ["pt", "en", "fr"];
  for (const key of order) {
    const url = notes[key as keyof typeof notes];
    if (url) return url;
  }
  return null;
}
