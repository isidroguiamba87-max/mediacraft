-- Salas de conversa dos painelistas (2026-11-29). Substitui o link único por
-- evento: o admin cria quantas salas quiser por evento, cada uma com o seu
-- link, para todo o evento ou para um painel, com limite de pessoas
-- (opcional), período em que está aberta e contacto para quem encontrar a
-- sala cheia. Quem entra fica registado em panel_room_participants; a
-- função join_panel_room garante que nunca entram mais do que o limite,
-- mesmo que várias pessoas carreguem em "Entrar" ao mesmo tempo.
-- Correr uma vez no SQL Editor do Supabase (depois de 2026-11-13_panel_interaction.sql).

create table if not exists panel_rooms (
  id uuid primary key default gen_random_uuid(),
  event_id text not null,
  token text not null unique,
  title text not null,
  scope text not null default 'all' check (scope in ('all', 'session')),
  session_label text,
  max_participants int check (max_participants is null or max_participants >= 1),
  opens_at timestamptz,
  closes_at timestamptz,
  contact_phone text,
  contact_whatsapp text,
  created_at timestamptz not null default now()
);
create index if not exists panel_rooms_event_id_idx on panel_rooms (event_id, created_at);

create table if not exists panel_room_participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references panel_rooms (id) on delete cascade,
  name text not null,
  key_hash text not null,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (room_id, key_hash)
);
create index if not exists panel_room_participants_room_idx on panel_room_participants (room_id, joined_at);

alter table panel_messages add column if not exists room_id uuid references panel_rooms (id) on delete cascade;
alter table panel_messages add column if not exists participant_id uuid references panel_room_participants (id) on delete set null;
create index if not exists panel_messages_room_idx on panel_messages (room_id, created_at);

-- O link antigo de cada evento passa a ser uma sala "Todo o evento", sem
-- limite, com as mensagens que já tinha — quem já tem o link continua a entrar.
insert into panel_rooms (event_id, token, title, scope)
select event_id, panel_token, 'Conversa geral', 'all'
from event_overrides
where panel_token is not null
on conflict (token) do nothing;

update panel_messages m
set room_id = r.id
from panel_rooms r
join event_overrides o on o.panel_token = r.token
where m.room_id is null and o.event_id = m.event_id;

alter table panel_rooms enable row level security;
alter table panel_room_participants enable row level security;

drop policy if exists "admin full access" on panel_rooms;
create policy "admin full access" on panel_rooms for all using (is_admin()) with check (is_admin());
drop policy if exists "admin full access" on panel_room_participants;
create policy "admin full access" on panel_room_participants for all using (is_admin()) with check (is_admin());

-- Entrada numa sala, de forma atómica: bloqueia a linha da sala, conta quem
-- já entrou e só acrescenta se houver lugar. Quem já entrou (mesma chave)
-- volta a entrar sem ocupar outro lugar.
-- Devolve: 'joined' | 'already' | 'full' | 'not_open' | 'closed' | 'not_found'
-- e o id do participante.
create or replace function join_panel_room(p_room_id uuid, p_name text, p_key_hash text)
returns table (status text, participant_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  r panel_rooms%rowtype;
  existing uuid;
  taken int;
  new_id uuid;
begin
  select * into r from panel_rooms where id = p_room_id for update;
  if not found then
    return query select 'not_found'::text, null::uuid; return;
  end if;

  select id into existing from panel_room_participants where room_id = p_room_id and key_hash = p_key_hash;
  if existing is not null then
    update panel_room_participants set last_seen_at = now() where id = existing;
    return query select 'already'::text, existing; return;
  end if;

  if r.opens_at is not null and now() < r.opens_at then
    return query select 'not_open'::text, null::uuid; return;
  end if;
  if r.closes_at is not null and now() >= r.closes_at then
    return query select 'closed'::text, null::uuid; return;
  end if;

  if r.max_participants is not null then
    select count(*) into taken from panel_room_participants where room_id = p_room_id;
    if taken >= r.max_participants then
      return query select 'full'::text, null::uuid; return;
    end if;
  end if;

  insert into panel_room_participants (room_id, name, key_hash)
  values (p_room_id, left(trim(p_name), 80), p_key_hash)
  returning id into new_id;
  return query select 'joined'::text, new_id;
end;
$$;

-- Só o servidor (service role) chama esta função.
revoke all on function join_panel_room(uuid, text, text) from public, anon, authenticated;
grant execute on function join_panel_room(uuid, text, text) to service_role;

-- Faz o Supabase reconhecer logo as tabelas novas.
notify pgrst, 'reload schema';
