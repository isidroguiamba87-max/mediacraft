import Link from "next/link";
import { CONTACT_PAGE_SIZE, listContactMessages } from "@/lib/supabase/contactMessages";
import { MessageActions } from "@/components/admin/messages/MessageActions";
import { cn } from "@/lib/utils";

const when = new Intl.DateTimeFormat("pt-PT", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Maputo",
});

function pageHref(unread: boolean, page = 1) {
  const q = new URLSearchParams();
  if (unread) q.set("filtro", "novas");
  if (page > 1) q.set("pagina", String(page));
  const s = q.toString();
  return `/admin/mensagens${s ? `?${s}` : ""}`;
}

export default async function AdminMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string; pagina?: string }>;
}) {
  const { filtro, pagina } = await searchParams;
  const unread = filtro === "novas";
  const page = Math.min(10000, Math.max(1, Math.floor(Number(pagina)) || 1));
  const result = await listContactMessages(unread, page);
  const pages = result ? Math.ceil(result.total / CONTACT_PAGE_SIZE) : 0;

  return (
    <div>
      <h1 className="font-display text-2xl text-brand-navy">Mensagens</h1>
      <p className="mt-1 text-sm text-slate">Mensagens enviadas pelo formulário de contacto do site.</p>

      <div className="mt-6 flex gap-2">
        {[false, true].map((u) => (
          <Link
            key={String(u)}
            href={pageHref(u)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm font-medium",
              u === unread ? "border-brand-red bg-brand-red text-white" : "border-line text-slate hover:text-ink",
            )}
          >
            {u ? "Não lidas" : "Todas"}
          </Link>
        ))}
      </div>

      {!result ? (
        <Empty>
          Não foi possível ler as mensagens. Confirme que o SQL 2026-12-02_contact_messages.sql já foi corrido no
          Supabase.
        </Empty>
      ) : result.messages.length === 0 ? (
        <Empty>{unread ? "Não há mensagens por ler." : "Não há mensagens."}</Empty>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {result.messages.map((m) => (
            <li
              key={m.id}
              className={cn(
                "rounded-brand border border-line bg-paper p-5",
                !m.readAt && "border-l-4 border-l-brand-red",
              )}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <p className="min-w-0 font-semibold break-words text-ink">
                  {m.subject ?? "Sem assunto"}
                  {!m.readAt && (
                    <span className="ml-2 rounded-full bg-brand-red px-2 py-0.5 text-[11px] text-white">Nova</span>
                  )}
                </p>
                <time dateTime={m.createdAt} className="text-xs text-slate">
                  {when.format(new Date(m.createdAt))}
                </time>
              </div>
              <p className="mt-1 text-sm break-words text-slate">
                {m.name} · {m.email}
                {m.phone && ` · ${m.phone}`}
              </p>
              <p className="mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-ink">{m.message}</p>
              <MessageActions id={m.id} email={m.email} subject={m.subject} read={!!m.readAt} />
            </li>
          ))}
        </ul>
      )}

      {(pages > 1 || page > 1) && (
        <div className="mt-6 flex items-center gap-4 text-sm text-slate">
          {page > 1 && <Link href={pageHref(unread, page - 1)}>← Mais recentes</Link>}
          {pages > 0 && (
            <span>
              Página {page} de {pages}
            </span>
          )}
          {page < pages && <Link href={pageHref(unread, page + 1)}>Mais antigas →</Link>}
        </div>
      )}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-6 rounded-brand border border-dashed border-line bg-paper px-6 py-16 text-center text-sm text-slate">
      {children}
    </p>
  );
}
