-- "Ver todas as fotos" (2026-12-07): o admin junta umas fotos ao evento aqui e
-- cola o link da galeria completa noutro site (ex.: Pixieset). A galeria do
-- evento mostra um botão que leva até lá. Aqui fica só o link.
-- Correr uma vez no SQL Editor do Supabase deste site.

create table if not exists gallery_more_links (
  event_id text primary key,
  url text not null,
  updated_at timestamptz not null default now()
);

alter table gallery_more_links enable row level security;

drop policy if exists "public read" on gallery_more_links;
create policy "public read" on gallery_more_links for select using (true);

drop policy if exists "admin full access" on gallery_more_links;
create policy "admin full access" on gallery_more_links for all using (is_admin()) with check (is_admin());

grant select on gallery_more_links to anon;
grant select, insert, update, delete on gallery_more_links to authenticated;

notify pgrst, 'reload schema';
