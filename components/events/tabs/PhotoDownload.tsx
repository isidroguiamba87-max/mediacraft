"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Download, Loader2 } from "lucide-react";

const FORMATS = [
  { label: "JPG", ext: "jpg", type: "image/jpeg" },
  { label: "PNG", ext: "png", type: "image/png" },
  { label: "WEBP", ext: "webp", type: "image/webp" },
] as const;

type Format = (typeof FORMATS)[number];

/** The photo in the asked format. Converted in the browser; when the stored
 * file already has that format (every upload is kept as WebP) it's untouched. */
async function convert(source: Blob, format: Format): Promise<Blob> {
  if (source.type === format.type) return source;
  const bitmap = await createImageBitmap(source);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  if (format.ext === "jpg") {
    // JPG has no transparency — without this it would come out black
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, format.type, 0.92));
  // a browser that can't write the format silently hands back a PNG
  if (!blob || blob.type !== format.type) throw new Error("unsupported format");
  return blob;
}

/** "Baixar" JPG / PNG / WEBP for one gallery photo (client 2026-12-03). */
export function PhotoDownload({ url, name }: { url: string; name: string }) {
  const t = useTranslations("eventTabs");
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  async function download(format: Format) {
    setBusy(format.ext);
    setFailed(false);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(String(res.status));
      const href = URL.createObjectURL(await convert(await res.blob(), format));
      const a = document.createElement("a");
      a.href = href;
      a.download = `${name}.${format.ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-navy">
        {busy ? <Loader2 aria-hidden size={15} className="animate-spin" /> : <Download aria-hidden size={15} />}
        {t("libraryDownload")}
      </span>
      {FORMATS.map((f) => (
        <button
          key={f.ext}
          type="button"
          disabled={busy !== null}
          onClick={() => download(f)}
          aria-label={`${t("libraryDownload")} ${f.label}`}
          className="rounded-full border-2 border-brand-navy px-3 py-0.5 text-xs font-bold text-brand-navy transition-colors hover:border-brand-red hover:text-brand-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red disabled:opacity-50"
        >
          {f.label}
        </button>
      ))}
      <span role="status" className="text-xs text-brand-red">
        {failed && t("photoDownloadFailed")}
      </span>
    </div>
  );
}
