"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { createRoomAction, updateRoomAction, type RoomFormValues } from "@/app/admin/(protected)/interacao/actions";
import type { PanelRoomRow } from "@/lib/supabase/panelRoom";

/** ISO → value for <input type="datetime-local"> in the admin's own clock. */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const toIso = (local: string) => (local ? new Date(local).toISOString() : "");

const field =
  "h-11 w-full rounded-brand border border-line bg-paper px-4 text-sm text-ink outline-none transition-colors focus-visible:border-brand-red";
const label = "mb-1.5 block text-xs font-medium text-slate";

/**
 * Settings of one panelists' conversation, decided before its link is
 * generated (and editable later): name, for the whole event or one panel,
 * how many people may join (empty = no limit), when it opens / closes, and
 * the number shown to whoever finds it full.
 */
export function RoomForm({
  eventId,
  sessions,
  defaultPhone,
  room,
  onDone,
}: {
  eventId: string;
  /** Panel labels from the event's programme. */
  sessions: string[];
  defaultPhone: string;
  /** Editing an existing room; absent = creating a new one. */
  room?: PanelRoomRow;
  onDone?: () => void;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [scope, setScope] = useState<"all" | "session">(room?.scope ?? "all");
  const [limited, setLimited] = useState(room ? room.maxParticipants !== null : false);

  function submit(form: HTMLFormElement) {
    const f = new FormData(form);
    const get = (k: string) => String(f.get(k) ?? "");
    const values: RoomFormValues = {
      title: get("title"),
      scope,
      sessionLabel: scope === "session" ? get("sessionLabel") : "",
      maxParticipants: limited ? get("maxParticipants") : "",
      opensAt: toIso(get("opensAt")),
      closesAt: toIso(get("closesAt")),
      contactPhone: get("contactPhone"),
      contactWhatsapp: get("contactWhatsapp"),
    };
    start(async () => {
      const err = room ? await updateRoomAction(room.id, values) : await createRoomAction(eventId, values);
      setError(err);
      if (err) return;
      toast.success(room ? "Conversa actualizada." : "Conversa criada — o link já está pronto para copiar.");
      if (!room) form.reset();
      if (!room) {
        setScope("all");
        setLimited(false);
      }
      onDone?.();
    });
  }

  const radio = (active: boolean) =>
    `flex cursor-pointer items-center gap-2 rounded-brand border px-4 py-2.5 text-sm transition-colors ${active ? "border-brand-red bg-brand-red/5 text-ink" : "border-line bg-paper text-slate hover:bg-paper-2"}`;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
      className="grid gap-5"
    >
      <label className="block">
        <span className={label}>Nome da conversa</span>
        <input
          name="title"
          required
          maxLength={120}
          defaultValue={room?.title ?? ""}
          placeholder="Ex.: Painel 1 — oradores e moderador"
          className={field}
        />
      </label>

      <fieldset>
        <legend className={label}>Para quem é</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className={radio(scope === "all")}>
            <input type="radio" checked={scope === "all"} onChange={() => setScope("all")} className="accent-brand-red" />
            Todo o evento
          </label>
          <label className={radio(scope === "session")}>
            <input
              type="radio"
              checked={scope === "session"}
              onChange={() => setScope("session")}
              className="accent-brand-red"
            />
            Um painel específico
          </label>
        </div>
        {scope === "session" &&
          (sessions.length > 0 ? (
            <select name="sessionLabel" required defaultValue={room?.sessionLabel ?? ""} className={`${field} mt-2`}>
              <option value="" disabled>
                Escolha o painel…
              </option>
              {room?.sessionLabel && !sessions.includes(room.sessionLabel) && (
                <option value={room.sessionLabel}>{room.sessionLabel}</option>
              )}
              {sessions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : (
            <input
              name="sessionLabel"
              required
              maxLength={200}
              defaultValue={room?.sessionLabel ?? ""}
              placeholder="Nome do painel (o programa deste evento ainda está vazio)"
              className={`${field} mt-2`}
            />
          ))}
      </fieldset>

      <fieldset>
        <legend className={label}>Quantas pessoas podem entrar</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className={radio(!limited)}>
            <input type="radio" checked={!limited} onChange={() => setLimited(false)} className="accent-brand-red" />
            Sem limite
          </label>
          <label className={radio(limited)}>
            <input type="radio" checked={limited} onChange={() => setLimited(true)} className="accent-brand-red" />
            Número definido
          </label>
        </div>
        {limited && (
          <div className="mt-2 flex items-center gap-3">
            <input
              name="maxParticipants"
              type="number"
              min={1}
              max={1000}
              required
              defaultValue={room?.maxParticipants ?? 2}
              className={`${field} max-w-[8rem]`}
            />
            <span className="text-xs text-slate">
              As primeiras pessoas a entrar ficam com os lugares; quem vier depois vê “Grupo cheio” e o contacto
              abaixo.
            </span>
          </div>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={label}>Abre a (opcional)</span>
          <input name="opensAt" type="datetime-local" defaultValue={toLocalInput(room?.opensAt ?? null)} className={field} />
        </label>
        <label className="block">
          <span className={label}>Fecha a (opcional)</span>
          <input
            name="closesAt"
            type="datetime-local"
            defaultValue={toLocalInput(room?.closesAt ?? null)}
            className={field}
          />
        </label>
      </div>
      <p className="-mt-3 text-xs text-slate">Sem datas, a conversa fica aberta desde já e não fecha sozinha.</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={label}>Telefone para quem encontrar o grupo cheio</span>
          <input
            name="contactPhone"
            maxLength={40}
            defaultValue={room?.contactPhone ?? ""}
            placeholder={defaultPhone}
            className={field}
          />
        </label>
        <label className="block">
          <span className={label}>WhatsApp (se for outro número)</span>
          <input
            name="contactWhatsapp"
            maxLength={40}
            defaultValue={room?.contactWhatsapp ?? ""}
            placeholder="Igual ao telefone"
            className={field}
          />
        </label>
      </div>

      {error && <p className="text-sm text-brand-red">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "A guardar…" : room ? "Guardar alterações" : "Gerar link da conversa"}
        </Button>
        {onDone && room && (
          <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
