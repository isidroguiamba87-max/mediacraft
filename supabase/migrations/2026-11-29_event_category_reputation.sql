-- Reputação e Posicionamento (2026-11-29): terceira secção fixa da página
-- inicial, ao lado de Eventos e Comunicação — mesmo campo "Tipo" em
-- "Visual do Evento" no admin (ver 2026-11-19_event_category.sql).
-- Correr uma vez no SQL Editor do Supabase.
alter table event_overrides drop constraint if exists event_overrides_category_check;
alter table event_overrides add constraint event_overrides_category_check
  check (category in ('evento', 'comunicacao', 'reputacao'));
