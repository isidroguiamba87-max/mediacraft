import type { Metadata } from "next";
import { HardDrive } from "lucide-react";
import { getEvent, getPublicEvents } from "@/lib/pulse/endpoints";
import { listExternalAlbums } from "@/lib/gallery/external";
import { listGalleryLinks } from "@/lib/gallery/links";
import { galleryUsage, siteUsage, type ProjectUsage } from "@/lib/storage/usage";

export const metadata: Metadata = { title: "Armazenamento" };
export const dynamic = "force-dynamic";

function size(bytes: number): string {
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

/**
 * How much file space each Supabase project uses, how much is left and how
 * much each event takes (client 2026-12-07). Two projects: this site's own
 * (photos uploaded here, covers, logos, PDFs) and the photo site's
 * (fotos.mediacraft.co.mz albums).
 */
export default async function StoragePage() {
  const [{ events }, links, albums] = await Promise.all([
    getPublicEvents({ status: "all" }),
    listGalleryLinks(),
    listExternalAlbums().catch(() => []),
  ]);
  const titles = new Map(events.map((e) => [e.id, e.title]));
  const eventOfAlbum = (slug: string) => links.find((l) => l.albumSlug === slug)?.eventId;

  const [site, gallery] = await Promise.all([
    siteUsage((id) => titles.get(id) ?? id),
    galleryUsage(
      (slug) => {
        const id = eventOfAlbum(slug);
        return (id && titles.get(id)) ?? albums.find((a) => a.slug === slug)?.name ?? slug;
      },
      (slug) => slug,
    ),
  ]);

  // events past the first page of Pulse's list: ask for them one by one
  await Promise.all(
    site.rows
      .filter((r) => r.label === r.key && !r.key.startsWith("__"))
      .map(async (r) => {
        r.label = (await getEvent(r.key).catch(() => null))?.event?.title ?? "Evento que já não está no Pulse";
      }),
  );

  return (
    <div>
      <h1 className="font-display text-2xl text-brand-navy">Armazenamento</h1>
      <p className="mt-1 text-sm text-slate">
        Espaço usado pelas fotos, vídeos e ficheiros em cada base de dados, quanto ainda resta e quanto ocupa cada
        evento.
      </p>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <ProjectCard
          title="Este site"
          hint="Fotos carregadas aqui no painel, capas, logótipos e programas em PDF."
          usage={site}
        />
        <ProjectCard title="Site de fotos" hint="Álbuns de fotos.mediacraft.co.mz." usage={gallery} />
      </div>
      <p className="mt-6 text-xs text-slate">
        O limite de cada base é o do plano gratuito do Supabase (1 GB). Se uma passar para um plano maior, diz-me
        para actualizar o valor aqui.
      </p>
    </div>
  );
}

function ProjectCard({ title, hint, usage }: { title: string; hint: string; usage: ProjectUsage }) {
  const pct = Math.min(100, (usage.used / usage.limit) * 100);
  const left = Math.max(0, usage.limit - usage.used);
  const bar = pct >= 90 ? "bg-brand-red" : pct >= 70 ? "bg-[#D4962B]" : "bg-emerald-600";
  return (
    <section className="rounded-brand border border-line bg-paper p-5">
      <div className="flex items-center gap-2">
        <HardDrive aria-hidden size={18} className="text-brand-navy" />
        <h2 className="font-display text-lg text-brand-navy">{title}</h2>
      </div>
      <p className="mt-1 text-xs text-slate">{hint}</p>

      {usage.error ? (
        <p className="mt-4 text-sm text-brand-red">{usage.error}</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-2xl font-semibold text-ink">
              {size(usage.used)} <span className="text-sm font-normal text-slate">de {size(usage.limit)}</span>
            </p>
            <p className="text-sm text-slate">
              Resta <span className="font-semibold text-ink">{size(left)}</span>
            </p>
          </div>
          <div
            role="progressbar"
            aria-valuenow={Math.round(pct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${title}: ${Math.round(pct)}% usado`}
            className="mt-2 h-3 overflow-hidden rounded-full bg-paper-2"
          >
            <div className={`h-full rounded-full ${bar}`} style={{ width: `${Math.max(pct, 1)}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate">{pct.toFixed(1)}% usado</p>

          {usage.rows.length > 0 && (
            <table className="mt-5 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-slate">
                  <th className="py-2 font-medium">Evento</th>
                  <th className="py-2 text-right font-medium">Ficheiros</th>
                  <th className="py-2 text-right font-medium">Espaço</th>
                </tr>
              </thead>
              <tbody>
                {usage.rows.map((r) => (
                  <tr key={r.key} className="border-b border-line/60 last:border-0">
                    <td className="py-2 pr-3 text-ink">{r.label}</td>
                    <td className="py-2 text-right text-slate tabular-nums">{r.files}</td>
                    <td className="py-2 text-right font-medium text-ink tabular-nums">{size(r.bytes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </section>
  );
}
