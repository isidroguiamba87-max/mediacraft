"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ChevronDown, Copy, Pencil, RefreshCw, Trash2, UserMinus, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  deleteRoomAction,
  regenerateRoomLinkAction,
  removeParticipantAction,
} from "@/app/admin/(protected)/interacao/actions";
import type { AdminRoom, RoomState } from "@/lib/supabase/panelRoom";
import { DeleteMessageButton } from "./DeleteMessageButton";
import { RoomForm } from "./RoomForm";

const when = (iso: string) =>
  new Date(iso).toLocaleString("pt-PT", { dateStyle: "short", timeStyle: "short", timeZone: "Africa/Maputo" });

const STATE: Record<RoomState | "full", { label: string; cls: string }> = {
  open: { label: "Aberta", cls: "bg-emerald-100 text-emerald-800" },
  scheduled: { label: "Agendada", cls: "bg-amber-100 text-amber-800" },
  closed: { label: "Terminada", cls: "bg-slate-200 text-slate-700" },
  full: { label: "Cheia", cls: "bg-brand-red/10 text-brand-red" },
};

/**
 * One panelists' conversation in the admin: its settings at a glance, the
 * link to copy, who is inside (with "remove", which frees the seat) and
 * every message (with delete). Edit / new link / delete room on top.
 */
export function RoomCard({
  room,
  url,
  state,
  sessions,
  defaultPhone,
}: {
  room: AdminRoom;
  url: string;
  state: RoomState;
  sessions: string[];
  defaultPhone: string;
}) {
  const [editing, setEditing] = useState(false);
  const [showMessages, setShowMessages] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const count = room.participants.length;
  const full = room.maxParticipants !== null && count >= room.maxParticipants;
  const badge = state === "open" && full ? STATE.full : STATE[state];

  const run = (fn: () => Promise<void>, ok: string, fail: string) =>
    start(async () => {
      try {
        await fn();
        toast.success(ok);
      } catch {
        toast.error(fail);
      }
    });

  return (
    <article className="rounded-brand border border-line bg-paper p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-center gap-2 font-display text-lg text-brand-navy">
            {room.title}
            <span className={`rounded-full px-2.5 py-0.5 font-body text-[11px] font-bold ${badge.cls}`}>{badge.label}</span>
          </h3>
          <p className="mt-1 text-xs text-slate">
            {room.scope === "session" ? `Painel: ${room.sessionLabel}` : "Todo o evento"}
            {" · "}
            {room.maxParticipants !== null ? `${count} de ${room.maxParticipants} pessoas` : `${count} pessoas · sem limite`}
            {room.opensAt && ` · abre ${when(room.opensAt)}`}
            {room.closesAt && ` · fecha ${when(room.closesAt)}`}
          </p>
        </div>
        <div className="flex gap-1">
          <IconBtn label="Editar" onClick={() => setEditing((v) => !v)} disabled={pending}>
            <Pencil size={15} />
          </IconBtn>
          <IconBtn
            label="Gerar link novo"
            disabled={pending}
            onClick={() => {
              if (!confirm("Gerar um link novo? O link actual deixa de funcionar, mesmo para quem já entrou.")) return;
              run(() => regenerateRoomLinkAction(room.id), "Novo link gerado.", "Não foi possível gerar o link.");
            }}
          >
            <RefreshCw size={15} />
          </IconBtn>
          <IconBtn
            label="Apagar conversa"
            disabled={pending}
            onClick={() => {
              if (!confirm(`Apagar a conversa “${room.title}”, quem entrou e todas as mensagens? Não pode ser desfeito.`))
                return;
              run(() => deleteRoomAction(room.id), "Conversa apagada.", "Não foi possível apagar.");
            }}
          >
            <Trash2 size={15} />
          </IconBtn>
        </div>
      </header>

      {editing && (
        <div className="mt-4 rounded-brand border border-line bg-paper-2 p-4">
          <RoomForm
            eventId={room.eventId}
            sessions={sessions}
            defaultPhone={defaultPhone}
            room={room}
            onDone={() => setEditing(false)}
          />
        </div>
      )}

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          className="h-11 w-full rounded-brand border border-line bg-paper-2 px-4 text-sm text-ink"
        />
        <Button
          type="button"
          className="shrink-0 justify-center"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            } catch {
              toast.error("Copie o link à mão.");
            }
          }}
        >
          <Copy size={16} />
          {copied ? "Copiado!" : "Copiar link"}
        </Button>
      </div>

      <section className="mt-5">
        <p className="flex items-center gap-2 text-xs font-medium text-slate">
          <Users size={14} /> Intervenientes ({count}
          {room.maxParticipants !== null ? ` / ${room.maxParticipants}` : ""})
        </p>
        {count === 0 ? (
          <p className="mt-2 text-sm text-slate">Ainda ninguém entrou.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line rounded-brand border border-line">
            {room.participants.map((p) => {
              const sent = room.messages.filter((m) => m.participantId === p.id).length;
              return (
                <li key={p.id} className="flex items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{p.name}</p>
                    <p className="text-xs text-slate">
                      Entrou {when(p.joinedAt)} · visto {when(p.lastSeenAt)} · {sent}{" "}
                      {sent === 1 ? "mensagem" : "mensagens"}
                    </p>
                  </div>
                  <IconBtn
                    label={`Retirar ${p.name}`}
                    disabled={pending}
                    onClick={() => {
                      if (!confirm(`Retirar ${p.name} desta conversa? O lugar fica livre; as mensagens ficam.`)) return;
                      run(() => removeParticipantAction(p.id), "Pessoa retirada.", "Não foi possível retirar.");
                    }}
                  >
                    <UserMinus size={15} />
                  </IconBtn>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-5">
        <button
          type="button"
          onClick={() => setShowMessages((v) => !v)}
          className="flex items-center gap-1.5 text-xs font-medium text-slate hover:text-brand-red"
        >
          <ChevronDown size={14} className={`transition-transform ${showMessages ? "rotate-180" : ""}`} />
          Mensagens ({room.messages.length})
        </button>
        {showMessages &&
          (room.messages.length === 0 ? (
            <p className="mt-2 text-sm text-slate">Ainda não há mensagens.</p>
          ) : (
            <ul className="mt-2 flex max-h-[28rem] flex-col gap-2 overflow-y-auto">
              {room.messages.map((m) => (
                <li key={m.id} className="flex items-start gap-3 rounded-brand border border-line bg-paper-2 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
                      <span className="font-medium text-ink">{m.name}</span>
                      <span className="text-xs text-slate">{when(m.createdAt)}</span>
                    </p>
                    <p className="mt-1 text-sm whitespace-pre-line text-ink">{m.message}</p>
                  </div>
                  <DeleteMessageButton id={m.id} />
                </li>
              ))}
            </ul>
          ))}
      </section>
    </article>
  );
}

function IconBtn({
  label,
  children,
  ...rest
}: { label: string; children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-slate hover:bg-paper-2 hover:text-brand-red disabled:opacity-50"
      {...rest}
    >
      {children}
    </button>
  );
}
