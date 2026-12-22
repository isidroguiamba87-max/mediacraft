"use server";

import { revalidatePath } from "next/cache";
import { cleanLiveInfo, type EventLiveInfo } from "@/lib/events/liveInfo";
import { createClient } from "@/lib/supabase/server";
import { finalizePdfUpload } from "@/lib/supabase/mediaUpload";
import {
  type EventCategory,
  saveEventOverride,
  clearEventOverride,
  uploadEventCover,
} from "@/lib/supabase/eventOverrides";
import type { ExtraDocument } from "@/lib/events/extraDocuments";

function revalidateEvent(eventId: string) {
  revalidatePath("/admin/eventos");
  revalidatePath(`/eventos/${eventId}`);
  // the home page splits Eventos / Comunicação by this override
  revalidatePath("/", "layout");
}

export async function saveEventOverrideAction(
  eventId: string,
  existingCoverUrl: string | null,
  existingLogoUrl: string | null,
  existingTagline: string | null,
  existingLiveInfo: EventLiveInfo | null,
  existingCategory: EventCategory,
  existingChannels: string | null,
  existingExtraDocuments: ExtraDocument[],
  formData: FormData,
) {
  // Already uploaded straight to Storage client-side — see
  // lib/supabase/clientUpload.ts and uploadEventCover.
  const tempPath = formData.get("cover");
  const coverImageUrl =
    typeof tempPath === "string" && tempPath.length > 0
      ? await uploadEventCover(tempPath)
      : formData.get("removeCover") === "on"
        ? null
        : existingCoverUrl;

  const accentColor = String(formData.get("accentColor") ?? "").trim() || null;
  const overlayRaw = String(formData.get("overlayColor") ?? "").trim();
  const overlayColor =
    overlayRaw === "default"
      ? null
      : /^#[0-9a-fA-F]{8}(,#[0-9a-fA-F]{8})?$/.test(overlayRaw)
        ? overlayRaw.toLowerCase()
        : undefined;

  const logoTemp = formData.get("logo");
  const logoUrl =
    typeof logoTemp === "string" && logoTemp.length > 0
      ? await uploadEventCover(logoTemp)
      : formData.get("removeLogo") === "on"
        ? null
        : existingLogoUrl;
  const taglineRaw = String(formData.get("tagline") ?? "").trim();
  const tagline = taglineRaw || null;

  const liveInfo = cleanLiveInfo({
    joinUrl: formData.get("liveJoinUrl"),
    meetingId: formData.get("liveMeetingId"),
    passcode: formData.get("livePasscode"),
    chatUrl: formData.get("liveChatUrl"),
    instructions: formData.get("liveInstructions"),
  });
  const liveChanged = JSON.stringify(liveInfo) !== JSON.stringify(existingLiveInfo);

  // Programme PDF: a new upload replaces it (and restamps the date);
  // "remove" clears it; otherwise untouched.
  const pdfTemp = formData.get("programPdf");
  const programPdfUrl =
    typeof pdfTemp === "string" && pdfTemp.length > 0
      ? await finalizePdfUpload(await createClient(), pdfTemp)
      : formData.get("removeProgramPdf") === "on"
        ? null
        : undefined;

  // Concept note PDFs, one per language (pt = the original column): same
  // rules as the programme PDF.
  async function conceptNote(field: string, removeField: string) {
    const temp = formData.get(field);
    return typeof temp === "string" && temp.length > 0
      ? await finalizePdfUpload(await createClient(), temp)
      : formData.get(removeField) === "on"
        ? null
        : undefined;
  }
  const conceptNoteUrl = await conceptNote("conceptNote", "removeConceptNote");
  const conceptNoteUrlEn = await conceptNote("conceptNoteEn", "removeConceptNoteEn");
  const conceptNoteUrlFr = await conceptNote("conceptNoteFr", "removeConceptNoteFr");

  // Extra documents: tick to remove; one new PDF (with its title) per save.
  const removeDocs = new Set(formData.getAll("removeDocument").map(String));
  const docTemp = formData.get("extraDocument");
  const docTitle = String(formData.get("extraDocumentTitle") ?? "").trim();
  const docName = String(formData.get("extraDocumentName") ?? "").replace(/\.pdf$/i, "").trim();
  const newDoc: ExtraDocument | null =
    typeof docTemp === "string" && docTemp.length > 0
      ? { title: docTitle || docName || "Documento", url: await finalizePdfUpload(await createClient(), docTemp) }
      : null;
  const extraDocuments =
    removeDocs.size > 0 || newDoc
      ? [...existingExtraDocuments.filter((d) => !removeDocs.has(d.url)), ...(newDoc ? [newDoc] : [])]
      : undefined;

  const categoryRaw = formData.get("category");
  const category: EventCategory =
    categoryRaw === "comunicacao" || categoryRaw === "reputacao" ? categoryRaw : "evento";
  const channels = String(formData.get("channels") ?? "").trim() || null;

  try {
    await saveOverride();
  } catch (err) {
    // Database without the Eventos/Comunicação columns yet — say exactly
    // what's missing instead of a bare 500.
    const msg = typeof err === "object" && err && "message" in err ? String(err.message) : "";
    if (/'(concept_note_url_en|concept_note_url_fr|extra_documents)' column/.test(msg)) {
      return {
        error:
          "Falta correr a migração supabase/migrations/2026-12-22_event_documents.sql no Supabase (SQL Editor) para poder carregar o Concept note em inglês/francês e os documentos extra.",
      };
    }
    if (/'concept_note_url' column/.test(msg)) {
      return {
        error:
          "Falta correr a migração supabase/migrations/2026-12-14_event_concept_note.sql no Supabase (SQL Editor) para poder carregar o Concept note.",
      };
    }
    if (/'(category|channels)' column/.test(msg)) {
      return {
        error:
          "Falta correr a migração supabase/migrations/2026-11-19_event_category.sql no Supabase (SQL Editor) para poder escolher Eventos / Comunicação.",
      };
    }
    if (/event_overrides_category_check/.test(msg)) {
      return {
        error:
          "Falta correr a migração supabase/migrations/2026-11-29_event_category_reputation.sql no Supabase (SQL Editor) para poder escolher Reputação.",
      };
    }
    throw err;
  }
  revalidateEvent(eventId);
  return { error: null };

  async function saveOverride() {
  await saveEventOverride(eventId, {
    coverImageUrl,
    accentColor,
    overlayColor,
    // only written when something actually changed, so this form still
    // saves on a database that hasn't run the logo/tagline migration yet
    ...(logoUrl !== existingLogoUrl ? { logoUrl } : {}),
    ...(tagline !== existingTagline ? { tagline } : {}),
    ...(liveChanged ? { liveInfo } : {}),
    ...(programPdfUrl !== undefined ? { programPdfUrl } : {}),
    ...(conceptNoteUrl !== undefined ? { conceptNoteUrl } : {}),
    ...(conceptNoteUrlEn !== undefined ? { conceptNoteUrlEn } : {}),
    ...(conceptNoteUrlFr !== undefined ? { conceptNoteUrlFr } : {}),
    ...(extraDocuments !== undefined ? { extraDocuments } : {}),
    ...(category !== existingCategory ? { category } : {}),
    ...(channels !== existingChannels ? { channels } : {}),
  });
  }
}

export async function clearEventOverrideAction(eventId: string) {
  await clearEventOverride(eventId);
  revalidateEvent(eventId);
}
