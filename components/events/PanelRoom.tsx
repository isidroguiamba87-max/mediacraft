"use client";

import { useCallback, useEffect, useRef, useState, type SubmitEvent } from "react";
import { intlLocale } from "@/lib/utils";
import { useLocale, useTranslations } from "next-intl";
import { LogIn, MessageCircle, Phone, Send, Users } from "lucide-react";
import { siteConfig } from "@/config/site.config";
import type { PanelMessage, PublicRoomInfo } from "@/lib/supabase/panelRoom";

const POLL_MS = 5000;
const NAME_KEY = "mediacraft:panel-room-name";
const keyFor = (token: string) => `mediacraft:panel-key:${token}`;

type RoomData = {
  room: PublicRoomInfo;
  me: { id: string; name: string } | null;
  participants?: { id: string; name: string }[];
  messages?: PanelMessage[];
};

/** Per-room browser key — what keeps your seat when you come back. */
function readOrCreateKey(token: string): string {
  try {
    const saved = localStorage.getItem(keyFor(token));
    if (saved) return saved;
    const fresh = `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "");
    localStorage.setItem(keyFor(token), fresh);
    return fresh;
  } catch {
    // storage blocked: a key for this visit only
    return `${crypto.randomUUID()}${crypto.randomUUID()}`.replace(/-/g, "");
  }
}

/** "+258 84 000 431" / "87 000 234" → "25884000431" / "25887000234" for wa.me. */
function waDigits(phone: string): string {
  const d = phone.replace(/\D/g, "");
  return d.startsWith("258") ? d : `258${d}`;
}

/**
 * A panelists' chat room (2026-11-29). Open the link → write your name →
 * "Entrar" takes one of the room's seats. When every seat is taken the
 * visitor sees "Grupo cheio" with the organisers' phone and WhatsApp
 * instead. Outside the room's time window it says when it opens / that it
 * has ended. Inside: who is in the room, the message box and the
 * conversation, refreshed every few seconds.
 */
export function PanelRoom({ eventId, token }: { eventId: string; token: string }) {
  const t = useTranslations("panelRoom");
  const locale = useLocale();
  const api = `/api/panel/${encodeURIComponent(eventId)}/${encodeURIComponent(token)}`;
  const [data, setData] = useState<RoomData | null>(null);
  const [failed, setFailed] = useState(false);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error" | "full">("idle");
  const keyRef = useRef("");
  const listRef = useRef<HTMLDivElement>(null);
  const lastCount = useRef(0);

  const load = useCallback(async () => {
    if (!keyRef.current) keyRef.current = readOrCreateKey(token);
    try {
      const res = await fetch(api, { cache: "no-store", headers: { "x-panel-key": keyRef.current } });
      if (!res.ok) {
        setFailed(true);
        return;
      }
      setFailed(false);
      setData((await res.json()) as RoomData);
    } catch {
      /* offline for a moment — next poll retries */
    }
  }, [api, token]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NAME_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of a per-device convenience
      if (saved) setName(saved);
    } catch {
      /* storage blocked — the field just starts empty */
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch-on-mount, then poll
    void load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  // keep the newest message in view when new ones arrive
  const messages = data?.messages;
  useEffect(() => {
    const n = messages?.length ?? 0;
    if (n > lastCount.current && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    lastCount.current = n;
  }, [messages]);

  async function post(body: Record<string, string>) {
    return fetch(api, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, key: keyRef.current }),
    });
  }

  async function onJoin(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    setStatus("sending");
    try {
      const res = await post({ action: "join", name: name.trim() });
      if (res.status === 409) {
        setStatus("full");
        await load();
        return;
      }
      if (!res.ok) throw new Error("failed");
      try {
        localStorage.setItem(NAME_KEY, name.trim());
      } catch {
        /* ignore */
      }
      setStatus("idle");
      await load();
    } catch {
      setStatus("error");
      await load();
    }
  }

  async function onSend(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!text.trim()) return;
    setStatus("sending");
    try {
      const res = await post({ action: "message", message: text.trim() });
      if (!res.ok) throw new Error("failed");
      setText("");
      setStatus("idle");
      await load();
    } catch {
      setStatus("error");
      await load();
    }
  }

  const fmt = (iso: string, withYear = false) =>
    new Intl.DateTimeFormat(intlLocale(locale), {
      day: "2-digit",
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Maputo",
    }).format(new Date(iso));

  const wrap = "mx-auto max-w-container px-4 pb-16 font-body sm:px-6 lg:px-10";
  const card = "rounded-[1.5rem] border border-brand-red/50 bg-white p-6 shadow-sm sm:p-8";
  const heading = (s: string) => (
    <h2 className="text-brand-red">
      <span className="block font-body text-xl font-bold tracking-wide uppercase sm:text-2xl">{s}</span>
    </h2>
  );

  if (failed && !data) {
    return (
      <div className={wrap}>
        <div className={`${card} mx-auto max-w-xl text-center`}>
          <p className="text-sm text-slate">{t("unavailable")}</p>
        </div>
      </div>
    );
  }
  if (!data) {
    return (
      <div className={wrap}>
        <p className="py-10 text-center text-sm text-slate">{t("loading")}</p>
      </div>
    );
  }

  const { room, me } = data;
  const seats =
    room.maxParticipants !== null
      ? t("seats", { count: room.count, max: room.maxParticipants })
      : t("people", { count: room.count });
  const windowLine =
    room.opensAt || room.closesAt
      ? [room.opensAt && t("opensAt", { date: fmt(room.opensAt, true) }), room.closesAt && t("closesAt", { date: fmt(room.closesAt, true) })]
          .filter(Boolean)
          .join(" · ")
      : null;

  // ---------------------------------------------------------------- not inside yet
  if (!me) {
    const phone = room.contactPhone || siteConfig.contact.phones[0];
    const whatsapp = room.contactWhatsapp || room.contactPhone || siteConfig.contact.phones[0];
    const full = room.full || status === "full";

    if (full || room.state === "closed") {
      return (
        <div className={wrap}>
          <div className={`${card} mx-auto max-w-xl text-center`}>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-red/10 text-brand-red">
              <Users aria-hidden className="h-7 w-7" />
            </span>
            <div className="mt-4">{heading(full ? t("fullTitle") : t("closedTitle"))}</div>
            <p className="mt-2 text-sm leading-relaxed text-slate">{full ? t("fullText") : t("closedText")}</p>

            <div className="mt-6 rounded-2xl bg-brand-navy p-5 text-white">
              <p className="text-xs font-bold tracking-[0.14em] uppercase opacity-80">{t("contactTitle")}</p>
              <p className="mt-2 text-2xl font-bold tracking-wide">{phone}</p>
              <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                <a
                  href={`tel:${phone.replace(/\s/g, "")}`}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-brand-navy uppercase transition-colors hover:bg-white/90"
                >
                  <Phone aria-hidden className="h-4 w-4" />
                  {t("call")}
                </a>
                <a
                  href={`https://wa.me/${waDigits(whatsapp)}?text=${encodeURIComponent(t("whatsappText", { room: room.title }))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-white uppercase transition-colors hover:bg-[#1ebe5b]"
                >
                  <MessageCircle aria-hidden className="h-4 w-4" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (room.state === "scheduled") {
      return (
        <div className={wrap}>
          <div className={`${card} mx-auto max-w-xl text-center`}>
            {heading(t("scheduledTitle"))}
            <p className="mt-2 text-sm text-slate">{t("scheduledText", { date: fmt(room.opensAt!, true) })}</p>
            <p className="mt-4 text-xs font-bold tracking-wide text-brand-navy uppercase">{seats}</p>
          </div>
        </div>
      );
    }

    return (
      <div className={wrap}>
        <form onSubmit={onJoin} className={`${card} mx-auto max-w-xl`}>
          {heading(t("joinTitle"))}
          <p className="mt-1 text-sm text-slate">{t("joinIntro")}</p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-navy/5 px-3 py-1 text-xs font-bold text-brand-navy">
            <Users aria-hidden className="h-3.5 w-3.5" />
            {seats}
          </p>
          {windowLine && <p className="mt-2 text-xs text-slate">{windowLine}</p>}
          <label className="mt-6 block">
            <span className="mb-1.5 block text-[13px] font-bold text-brand-navy">{t("name")}</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
              autoComplete="name"
              className="h-11 w-full rounded-[10px] border border-brand-red/55 bg-white px-3.5 text-sm text-ink outline-none focus-visible:border-brand-red focus-visible:ring-2 focus-visible:ring-brand-red/15"
            />
          </label>
          <button
            type="submit"
            disabled={status === "sending" || !name.trim()}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-red px-6 py-2.5 text-sm font-bold tracking-wide text-white uppercase transition-colors hover:bg-brand-red-deep disabled:opacity-50"
          >
            <LogIn aria-hidden className="h-4 w-4" />
            {status === "sending" ? t("joining") : t("join")}
          </button>
          {status === "error" && <p className="mt-3 text-sm text-brand-red">{t("error")}</p>}
        </form>
      </div>
    );
  }

  // ---------------------------------------------------------------- inside
  const closed = room.state !== "open";
  return (
    <div className={`${wrap} grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]`}>
      <div className="flex h-fit flex-col gap-6 lg:sticky lg:top-6">
        <form onSubmit={onSend} className={card}>
          {heading(t("title"))}
          <p className="mt-1 text-sm text-slate">{t("intro", { name: me.name })}</p>
          {windowLine && <p className="mt-2 text-xs text-slate">{windowLine}</p>}
          {closed ? (
            <p className="mt-6 rounded-xl bg-paper-2 p-4 text-sm text-slate">
              {room.state === "closed" ? t("closedText") : t("scheduledText", { date: fmt(room.opensAt!, true) })}
            </p>
          ) : (
            <>
              <label className="mt-6 block">
                <span className="mb-1.5 block text-[13px] font-bold text-brand-navy">{t("message")}</span>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={2000}
                  required
                  rows={5}
                  placeholder={t("placeholder")}
                  className="w-full resize-none rounded-[10px] border border-brand-red/55 bg-white px-3.5 py-3 text-sm text-ink outline-none placeholder:text-slate/80 focus-visible:border-brand-red focus-visible:ring-2 focus-visible:ring-brand-red/15"
                />
              </label>
              <button
                type="submit"
                disabled={status === "sending" || !text.trim()}
                className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-red px-6 py-2.5 text-sm font-bold tracking-wide text-white uppercase transition-colors hover:bg-brand-red-deep disabled:opacity-50"
              >
                <Send aria-hidden className="h-4 w-4" />
                {status === "sending" ? t("sending") : t("send")}
              </button>
              {status === "error" && <p className="mt-3 text-sm text-brand-red">{t("error")}</p>}
            </>
          )}
        </form>

        <div className="rounded-[1.5rem] border border-line bg-white p-5 sm:p-6">
          <p className="flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-brand-navy uppercase">
            <Users aria-hidden className="h-4 w-4" />
            {t("inRoom")} · {seats}
          </p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {(data.participants ?? []).map((p) => (
              <li
                key={p.id}
                className={`rounded-full px-3 py-1 text-sm ${p.id === me.id ? "bg-brand-red/10 font-bold text-brand-red" : "bg-paper-2 text-ink"}`}
              >
                {p.name}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section aria-live="polite" className="rounded-[1.5rem] border border-line bg-paper-2 p-4 sm:p-6">
        <p className="px-2 text-xs font-bold tracking-[0.14em] text-brand-navy uppercase">
          {t("conversation")} {messages ? `· ${messages.length}` : ""}
        </p>
        <div ref={listRef} className="mt-3 flex max-h-[65vh] flex-col gap-3 overflow-y-auto px-1 pb-1">
          {!messages || messages.length === 0 ? (
            <p className="px-2 py-10 text-center text-sm text-slate">{t("empty")}</p>
          ) : (
            messages.map((m) => {
              const mine = m.participantId === me.id;
              return (
                <article
                  key={m.id}
                  className={`max-w-[92%] rounded-2xl px-4 py-3 shadow-sm ${mine ? "self-end bg-brand-red/10" : "self-start bg-white"}`}
                >
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-bold text-brand-navy">{m.name}</span>
                    <span className="text-[11px] text-slate">{fmt(m.createdAt)}</span>
                  </p>
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-ink">{m.message}</p>
                </article>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
