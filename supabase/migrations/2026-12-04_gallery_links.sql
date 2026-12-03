-- Galerias ligadas (2026-12-04): o admin liga um evento a um álbum do outro
-- site de fotos (fotos.mediacraft.co.mz). As fotos continuam lá; aqui fica só
-- qual álbum pertence a qual evento e qual foto é a capa.
-- Correr uma vez no SQL Editor do Supabase deste site.

create table if not exists gallery_links (
  event_id text primary key,
  album_slug text not null,
  cover_photo_id text,
  created_at timestamptz not null default now()
);

alter table gallery_links enable row level security;

drop policy if exists "public read" on gallery_links;
create policy "public read" on gallery_links for select using (true);

drop policy if exists "admin full access" on gallery_links;
create policy "admin full access" on gallery_links for all using (is_admin()) with check (is_admin());

grant select on gallery_links to anon;
grant select, insert, update, delete on gallery_links to authenticated;

-- Faz o Supabase reconhecer logo a tabela nova.
notify pgrst, 'reload schema';

-- Primeira ligação: THE PYNE AWARDS AFRICA (pode ser mudada no painel).
insert into gallery_links (event_id, album_slug)
values ('cmx81vkk7006vr01n9i3gcs6m', 'pyne-awards-2026')
on conflict (event_id) do nothing;
