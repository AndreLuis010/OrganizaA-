-- Índices que cobrem as chaves estrangeiras compostas (subject_id, user_id) / (formation_id, user_id)
drop index if exists public.subjects_formation_idx;
drop index if exists public.materials_subject_idx;
drop index if exists public.summaries_subject_idx;
drop index if exists public.flashcards_subject_idx;
drop index if exists public.questions_subject_idx;

create index subjects_formation_user_idx on public.subjects (formation_id, user_id);
create index materials_subject_user_idx on public.materials (subject_id, user_id);
create index summaries_subject_user_idx on public.summaries (subject_id, user_id);
create index flashcards_subject_user_idx on public.flashcards (subject_id, user_id);
create index questions_subject_user_idx on public.questions (subject_id, user_id);
