"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Mail, MailOpen, Reply, Trash2 } from "lucide-react";
import { deleteMessageAction, setMessageReadAction } from "@/app/admin/(protected)/mensagens/actions";

const buttonClass =
  "inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-slate transition-colors hover:border-brand-red hover:text-brand-red disabled:opacity-50";

export function MessageActions({
  id,
  email,
  subject,
  read,
}: {
  id: string;
  email: string;
  subject: string | null;
  read: boolean;
}) {
  const [pending, start] = useTransition();

  function run(action: () => Promise<void>, failure: string) {
    start(async () => {
      try {
        await action();
      } catch {
        toast.error(failure);
      }
    });
  }

  const replySubject = `Re: ${subject ?? "a sua mensagem à Media Craft Mozambique"}`;

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <a
        href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(replySubject)}`}
        className={buttonClass}
      >
        <Reply size={14} /> Responder por e-mail
      </a>
      <button
        type="button"
        disabled={pending}
        className={buttonClass}
        onClick={() => run(() => setMessageReadAction(id, !read), "Não foi possível atualizar a mensagem.")}
      >
        {read ? <Mail size={14} /> : <MailOpen size={14} />}
        {read ? "Marcar como não lida" : "Marcar como lida"}
      </button>
      <button
        type="button"
        disabled={pending}
        className={buttonClass}
        onClick={() => {
          if (!confirm("Apagar esta mensagem? Não pode ser desfeito.")) return;
          run(() => deleteMessageAction(id), "Não foi possível apagar a mensagem.");
        }}
      >
        <Trash2 size={14} /> Apagar
      </button>
    </div>
  );
}
