-- Mensagens do formulário de contacto (2026-12-02): passam a ser guardadas
-- e lidas no painel, em "Mensagens". Só o servidor (service role) insere;
-- só o admin lê, marca como lida e apaga.
-- Correr uma vez no SQL Editor do Supabase.

create table if not exists contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  subject text,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists contact_messages_created_at_idx on contact_messages (created_at desc);

alter table contact_messages enable row level security;

drop policy if exists "admin full access" on contact_messages;
create policy "admin full access" on contact_messages for all using (is_admin()) with check (is_admin());

-- Faz o Supabase reconhecer logo a tabela nova.
notify pgrst, 'reload schema';
