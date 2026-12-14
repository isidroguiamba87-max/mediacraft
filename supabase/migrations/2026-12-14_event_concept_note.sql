-- Concept note do evento em PDF (2026-12-14): o admin carrega-o em "Visual do
-- Evento"; o site mostra o botão "Baixar o Concept note" no topo do evento.
-- Correr uma vez no SQL Editor do Supabase.
alter table event_overrides add column if not exists concept_note_url text;
notify pgrst, 'reload schema';
