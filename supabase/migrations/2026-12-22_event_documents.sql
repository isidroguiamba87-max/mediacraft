-- Concept note por língua + documentos extra do evento (2026-12-22).
-- concept_note_url (já existente) fica como a versão em português; as
-- versões em inglês e francês são opcionais. O site oferece a da língua
-- escolhida pelo visitante (ou outra que exista, se essa faltar).
-- extra_documents: documentos carregados no painel, mostrados junto com
-- os documentos que vêm do Pulse, na secção Galeria → Documentos.
-- Correr uma vez no SQL Editor do Supabase.
alter table event_overrides add column if not exists concept_note_url_en text;
alter table event_overrides add column if not exists concept_note_url_fr text;
alter table event_overrides add column if not exists extra_documents jsonb not null default '[]'::jsonb;
notify pgrst, 'reload schema';
