"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Link2, Star, Unlink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { linkGalleryAction, setLinkedCoverAction, unlinkGalleryAction } from "@/app/admin/(protected)/galeria/actions";
import type { ExternalAlbum } from "@/lib/gallery/external";

const inputClass =
  "h-11 w-full rounded-brand border border-line bg-paper px-4 text-sm text-ink outline-none transition-colors focus-visible:border-brand-red";
const labelClass = "mb-1.5 block text-xs font-medium text-slate";
const COVER_PAGE = 24;

export interface LinkedGallery {
  eventId: string;
  eventTitle: string;
  albumName: string;
  coverPhotoId: string | null;
  photos: { id: string; url: string }[];
}

/** "Galerias ligadas": the admin picks an event and an album of the other
 * photo site; that album then is the event's gallery here. */
export function LinkedGalleries({
  view,
  events,
  albums,
  linked,
}: {
  /** "form" = connect an event to an album; "event" = the linked photos of
   * the event that is open. */
  view: "form" | "event";
  events: { id: string; title: string }[];
  albums: ExternalAlbum[];
  linked: LinkedGallery[];
}) {
  const [eventId, setEventId] = useState("");
  const [albumSlug, setAlbumSlug] = useState("");
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ error: string | null }>, done: string, after?: () => void) {
    startTransition(async () => {
      try {
        const { error } = await action();
        if (error) {
          toast.error(error, { duration: 10000 });
          return;
        }
        toast.success(done);
        after?.();
      } catch {
        toast.error("Não foi possível guardar.");
      }
    });
  }

  if (view === "event") {
    return (
      <section className="rounded-brand border border-line bg-paper px-5 pb-5">
        {linked.map((l) => (
          <LinkedCard
            key={l.eventId}
            link={l}
            pending={pending}
            onCover={(photoId) => run(() => setLinkedCoverAction(l.eventId, photoId), "Capa do álbum definida.")}
            onUnlink={() => {
              if (!confirm(`Desligar a galeria de "${l.eventTitle}"? As fotos não são apagadas do outro site.`)) return;
              run(() => unlinkGalleryAction(l.eventId), "Galeria desligada.");
            }}
          />
        ))}
      </section>
    );
  }

  return (
    <section className="rounded-brand border border-line bg-paper p-5">
      <h2 className="font-display text-lg text-brand-navy">Galerias ligadas</h2>
      <p className="mt-1 text-sm text-slate">
        Liga um evento a um álbum de fotos.mediacraft.co.mz. As fotos aparecem na Galeria do site e dentro do evento;
        as novas fotos desse álbum aparecem sozinhas em poucos minutos.
      </p>

      {albums.length === 0 ? (
        <p className="mt-4 text-sm text-brand-red">
          Não foi possível ler os álbuns de fotos.mediacraft.co.mz. Tenta mais tarde.
        </p>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const current = linked.find((l) => l.eventId === eventId);
            if (current && !confirm(`Este evento já está ligado a "${current.albumName}". Trocar de álbum?`)) return;
            run(() => linkGalleryAction(eventId, albumSlug), "Galeria ligada ao evento.", () => {
              setEventId("");
              setAlbumSlug("");
            });
          }}
          className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
        >
          <div>
            <label className={labelClass} htmlFor="link-event">
              Evento
            </label>
            <select
              id="link-event"
              required
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              className={inputClass}
            >
              <option value="" disabled>
                Escolhe o evento…
              </option>
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="link-album">
              Álbum
            </label>
            <select
              id="link-album"
              required
              value={albumSlug}
              onChange={(e) => setAlbumSlug(e.target.value)}
              className={inputClass}
            >
              <option value="" disabled>
                Escolhe o álbum…
              </option>
              {albums.map((a) => (
                <option key={a.slug} value={a.slug}>
                  {a.name} ({a.photoCount} fotos)
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" disabled={pending} className="justify-center">
            <Link2 size={16} />
            {pending ? "A guardar…" : "Ligar"}
          </Button>
        </form>
      )}
    </section>
  );
}

function LinkedCard({
  link,
  pending,
  onCover,
  onUnlink,
}: {
  link: LinkedGallery;
  pending: boolean;
  onCover: (photoId: string) => void;
  onUnlink: () => void;
}) {
  const [shown, setShown] = useState(COVER_PAGE);
  return (
    <div className="pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-base text-brand-navy">Fotos ligadas</h3>
          <p className="text-xs text-slate">
            Álbum: {link.albumName} · {link.photos.length} fotos
            {link.coverPhotoId ? "" : " · sem capa escolhida — carrega na ⭐ de uma foto"}
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={onUnlink}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-red disabled:opacity-50"
        >
          <Unlink size={15} />
          Desligar
        </button>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
        {link.photos.slice(0, shown).map((p) => {
          const isCover = p.id === link.coverPhotoId;
          return (
            <button
              key={p.id}
              type="button"
              disabled={pending}
              onClick={() => onCover(p.id)}
              aria-label={isCover ? "Capa do álbum" : "Usar como capa do álbum"}
              aria-pressed={isCover}
              className="relative aspect-square overflow-hidden rounded-brand border border-line"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- Supabase Storage image */}
              <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
              <Star
                aria-hidden
                size={18}
                className={`absolute top-1 right-1 drop-shadow ${isCover ? "fill-yellow-400 text-yellow-400" : "text-white"}`}
              />
            </button>
          );
        })}
      </div>
      {shown < link.photos.length && (
        <button
          type="button"
          onClick={() => setShown((n) => n + COVER_PAGE * 2)}
          className="mt-3 text-sm font-medium text-brand-navy underline"
        >
          Mostrar mais fotos
        </button>
      )}
    </div>
  );
}
