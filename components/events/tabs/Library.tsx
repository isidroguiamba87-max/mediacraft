"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FileText, Download, Eye, KeyRound, Lock } from "lucide-react";
import { getEventMaterials } from "@/lib/pulse/endpoints";
import { Button } from "@/components/ui/Button";
import type { PulseMaterial } from "@/lib/pulse/types";
import type { ExtraDocument } from "@/lib/events/extraDocuments";

/** "1784820636536-LOURENCO.pptx" → "LOURENCO" (upload stamp and extension off). */
const cleanFileName = (name: string) =>
  name
    .replace(/^\d{10,}-/, "")
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/[-_]+/g, " ")
    .trim();

/** "application/…presentation" → "PowerPoint"; falls back to the file's extension. */
function fileKind(type: string | undefined, name: string | undefined): string {
  const ext = name?.match(/\.([a-z0-9]{2,5})$/i)?.[1]?.toLowerCase() ?? "";
  if (type === "application/pdf" || ext === "pdf") return "PDF";
  if (/presentation|powerpoint/.test(type ?? "") || /^pptx?$/.test(ext)) return "PowerPoint";
  if (/wordprocessing|msword/.test(type ?? "") || /^docx?$/.test(ext)) return "Word";
  if (/spreadsheet|excel/.test(type ?? "") || /^xlsx?$/.test(ext)) return "Excel";
  return ext.toUpperCase();
}

/** Titled by its session (client 2026-12-02); the file's own name goes on
 * the second line, so two documents of one session stay apart. */
function toDisplayItems(materials: PulseMaterial[], eventId: string, qrCode: string) {
  return materials.map((m) => {
    const file = m.originalName ? cleanFileName(m.originalName) : "";
    const title = m.session?.title?.trim() || m.title?.trim() || file;
    const kind = fileKind(m.type, m.originalName);
    // Pulse sends "-" while a file has no real address
    const stored = /^https?:\/\//.test(m.url ?? "");
    const fileName = (m.originalName ?? "documento").replace(/^\d{10,}-/, "");
    const base = `/api/documents/${eventId}/${m.id}/${encodeURIComponent(fileName)}`;
    const code = qrCode ? `qrCode=${encodeURIComponent(qrCode)}` : "";
    const office = ["PowerPoint", "Word", "Excel"].includes(kind);
    // PDFs and images open in the browser. Office files need Microsoft's
    // viewer, which fetches the file itself — so never for code-locked
    // files: the participant's ticket code must not leave the site.
    const viewable =
      kind === "PDF" || /^image\/(png|jpe?g|webp|gif|avif)$/.test(m.type ?? "") || (office && !qrCode);
    return {
      id: m.id,
      name: title || kind,
      detail: [kind, file !== title ? file : ""].filter(Boolean).join(" · "),
      download: stored ? `${base}?${[code, "download=1"].filter(Boolean).join("&")}` : null,
      view: stored && viewable ? `${base}${code && `?${code}`}` : null,
      office,
    };
  });
}

type DisplayItem = ReturnType<typeof toDisplayItems>[number];

const actionClass =
  "flex shrink-0 items-center gap-1.5 text-sm font-medium text-brand-navy hover:text-brand-red";

/** Microsoft's viewer needs the file's full public address, known on click. */
function openOffice(path: string) {
  const src = encodeURIComponent(new URL(path, window.location.origin).href);
  window.open(
    `https://view.officeapps.live.com/op/view.aspx?src=${src}`,
    "_blank",
    "noopener,noreferrer",
  );
}

function FileRow({ name, detail, view, download, office }: DisplayItem) {
  const t = useTranslations("eventTabs");
  return (
    <li className="flex flex-wrap items-center gap-4 py-4 first:pt-0">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-brand bg-paper-2">
        <FileText size={18} className="text-brand-red" />
      </span>
      <div className="min-w-48 flex-1">
        <p className="text-sm font-medium text-ink">{name}</p>
        {detail && <p className="mt-0.5 text-xs break-words text-slate">{detail}</p>}
      </div>
      {download ? (
        <div className="flex shrink-0 items-center gap-5">
          {view &&
            (office ? (
              <button type="button" onClick={() => openOffice(view)} className={actionClass}>
                <Eye size={15} />
                {t("libraryView")}
              </button>
            ) : (
              <a href={view} target="_blank" rel="noopener noreferrer" className={actionClass}>
                <Eye size={15} />
                {t("libraryView")}
              </a>
            ))}
          <a href={download} download className={actionClass}>
            <Download size={15} />
            {t("libraryDownload")}
          </a>
        </div>
      ) : (
        <span className="shrink-0 text-xs text-slate">{t("libraryUnavailable")}</span>
      )}
    </li>
  );
}

/**
 * A private event's materials are gated by the participant's ticket QR
 * code (query param `qrCode`, confirmed from
 * `participant/materials.routes.ts` — NOT a bearer token). Which model
 * applies is Pulse's actual answer (client 2026-12-02): documents that
 * come without the code rule show to everyone; the "have a ticket code?"
 * box only appears while Pulse is asking for one (`locked`, the real
 * `E-109 QR_CODE_NEEDED`) — a normal state, not a failure; never shown as
 * fake materials, since those would look real and lead nowhere.
 *
 * Documents the admin uploads in "Visual do Evento" (client 2026-12-22)
 * are public: they are listed first and stay visible even while Pulse's
 * own materials wait for a ticket code.
 */
export function Library({
  eventId,
  initialMaterials,
  initialLocked,
  extraDocuments = [],
}: {
  eventId: string;
  initialMaterials: PulseMaterial[];
  initialLocked: boolean;
  extraDocuments?: ExtraDocument[];
}) {
  const t = useTranslations("eventTabs");
  const [materials, setMaterials] = useState(initialMaterials);
  const [locked, setLocked] = useState(initialLocked);
  const [error, setError] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState("");
  /** The code that actually unlocked this list, not what is being typed. */
  const [unlockedWith, setUnlockedWith] = useState("");
  const [busy, setBusy] = useState(false);

  async function onUnlock() {
    if (!qrCode.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const result = await getEventMaterials(eventId, { qrCode: qrCode.trim() });
      setMaterials(result.materials);
      setLocked(result.locked);
      if (!result.locked && !result.error) setUnlockedWith(qrCode.trim());
      setError(result.error);
    } finally {
      setBusy(false);
    }
  }

  const extras: DisplayItem[] = extraDocuments.map((d) => ({
    id: d.url,
    name: d.title,
    detail: "PDF",
    download: d.url,
    view: d.url,
    office: false,
  }));
  const items = [...extras, ...toDisplayItems(materials, eventId, unlockedWith)];

  return (
    <div>
      {locked && (
        <div className="mb-6 flex flex-col gap-3 rounded-brand border border-line bg-paper-2 p-4 sm:flex-row sm:items-center">
          <KeyRound size={18} className="hidden shrink-0 text-brand-red sm:block" />
          <div className="flex-1">
            <p className="text-sm font-medium text-ink">{t("libraryCodeTitle")}</p>
            <p className="text-xs text-slate">{t("libraryCodeHint")}</p>
          </div>
          <div className="flex gap-2">
            <input
              value={qrCode}
              onChange={(e) => setQrCode(e.target.value)}
              placeholder={t("libraryCodePlaceholder")}
              className="h-10 w-full rounded-brand border border-line px-3 text-sm outline-none focus-visible:border-brand-red sm:w-44"
            />
            <Button
              variant="secondary"
              onClick={onUnlock}
              disabled={busy || !qrCode.trim()}
              className="shrink-0"
            >
              {busy ? t("libraryCodeChecking") : t("libraryCodeUnlock")}
            </Button>
          </div>
        </div>
      )}

      {error && <p className="mb-4 text-xs text-brand-red">{error}</p>}

      {locked && extras.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-brand border border-dashed border-line py-16 text-center">
          <Lock size={22} className="text-slate" />
          <p className="text-sm text-slate">{t("libraryLocked")}</p>
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-slate">{t("libraryEmpty")}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {items.map((file) => (
            <FileRow key={file.id} {...file} />
          ))}
        </ul>
      )}
    </div>
  );
}
