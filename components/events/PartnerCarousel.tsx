import { Marquee } from "@/components/ui/Marquee";

export interface CarouselPartner {
  name: string;
  logoUrl: string | null;
  link: string | null;
  /** Section it came from ("Patrocinador Ouro"…) — shown as a tooltip. */
  group: string;
}

/**
 * Event "Parceiros e Apoios": small white tiles (logo + name) drifting very
 * slowly in an endless line (client 2026-12-07: "diminuir e fazer rodar
 * muito devagar"). Pauses on hover; stands still under reduced motion.
 * A short list is repeated so one loop always spans more than the screen.
 */
export function PartnerCarousel({ partners }: { partners: CarouselPartner[] }) {
  const copies = Math.max(1, Math.ceil(10 / partners.length));
  const items = Array.from({ length: copies }, () => partners).flat();

  return (
    <Marquee duration={items.length * 7} className="py-2 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
      {items.map((p, i) => {
        const tile = <Tile partner={p} />;
        return p.link ? (
          <a
            key={`${p.name}-${i}`}
            href={p.link}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={i < partners.length ? undefined : -1}
            className="group shrink-0 rounded-[0.9rem] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red"
          >
            {tile}
          </a>
        ) : (
          <div key={`${p.name}-${i}`} className="shrink-0">
            {tile}
          </div>
        );
      })}
    </Marquee>
  );
}

function Tile({ partner: p }: { partner: CarouselPartner }) {
  return (
    <div
      title={p.group ? `${p.name} · ${p.group}` : p.name}
      className="flex w-32 flex-col items-center gap-2 rounded-[0.9rem] border border-line bg-white px-3 pt-3 pb-2.5 shadow-[0_2px_8px_rgba(0,27,50,0.06)] transition-[border-color,box-shadow] duration-200 group-hover:border-brand-red group-hover:shadow-[0_6px_16px_rgba(0,27,50,0.12)] sm:w-36"
    >
      <div className="flex h-12 w-full items-center justify-center sm:h-14">
        {p.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote Pulse media
          <img src={p.logoUrl} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
        ) : (
          <span
            aria-hidden
            className="grid h-11 w-11 place-items-center rounded-full bg-brand-navy font-body text-sm font-bold text-white"
          >
            {initials(p.name)}
          </span>
        )}
      </div>
      <span className="line-clamp-2 min-h-[calc(2.5em+0.5rem)] w-full border-t border-line pt-2 text-center font-body text-[11px] leading-tight font-semibold text-brand-navy">
        {p.name}
      </span>
    </div>
  );
}

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter((w) => /^[A-Za-zÀ-ÿ]/.test(w) && w.length > 2)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || name.slice(0, 2).toUpperCase()
  );
}
