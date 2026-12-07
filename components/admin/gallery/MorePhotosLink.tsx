"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { setMorePhotosLinkAction } from "@/app/admin/(protected)/galeria/actions";

/** "Ver todas as fotos" (client 2026-12-07): a few photos live here, the full
 * set stays on another site (e.g. Pixieset) — the public gallery of the event
 * shows a button that leads there. */
export function MorePhotosLink({ eventId, initialUrl }: { eventId: string; initialUrl: string | null }) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [saved, setSaved] = useState(initialUrl ?? "");
  const [pending, startTransition] = useTransition();

  function save(value: string) {
    startTransition(async () => {
      try {
        const { error } = await setMorePhotosLinkAction(eventId, value);
        if (error) {
          toast.error(error, { duration: 10000 });
          return;
        }
        setUrl(value);
        setSaved(value);
        toast.success(value ? "Link guardado." : "Link retirado.");
      } catch {
        toast.error("Não foi possível guardar.");
      }
    });
  }

  return (
    <section className="rounded-brand border border-line bg-paper p-5">
      <h2 className="flex items-center gap-2 font-medium text-brand-navy">
        <ExternalLink aria-hidden size={16} />
        Link para todas as fotos
      </h2>
      <p className="mt-1 text-xs text-slate">
        Cola aqui o link da galeria completa deste evento (por exemplo, Pixieset). A galeria do evento mostra o botão
        &ldquo;Ver todas as fotos&rdquo;, que abre esse link.
      </p>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          save(url.trim());
        }}
      >
        <input
          type="url"
          inputMode="url"
          placeholder="https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          aria-label="Link para todas as fotos"
          className="h-11 w-full rounded-brand border border-line bg-paper px-4 text-sm text-ink outline-none transition-colors focus-visible:border-brand-red"
        />
        <div className="flex gap-2">
          <Button type="submit" disabled={pending || url.trim() === saved}>
            Guardar
          </Button>
          {saved && (
            <Button type="button" variant="ghost" disabled={pending} onClick={() => save("")}>
              Retirar
            </Button>
          )}
        </div>
      </form>
      {saved && (
        <a
          href={saved}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block max-w-full truncate text-xs text-brand-red underline"
        >
          {saved}
        </a>
      )}
    </section>
  );
}
