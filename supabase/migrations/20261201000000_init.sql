-- OrganizaAí · esquema inicial
-- Cada tabela pertence a um usuário (user_id) e só ele enxerga/edita as próprias linhas (RLS).

create schema if not exists private;

/* ---------- perfis ---------- */
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_.]{3,20}$'),
  username_key text generated always as (lower(username)) stored,
  accepted_terms_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index profiles_username_key_idx on public.profiles (username_key);

/* ---------- formações ---------- */
create table public.formations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  kind text not null check (kind in ('graduacao','tecnico','pos','outro')),
  period int not null check (period between 1 and 12),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index formations_user_idx on public.formations (user_id);

/* ---------- disciplinas ---------- */
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  formation_id uuid not null,
  name text not null check (char_length(name) between 2 and 60),
  period int not null check (period between 1 and 12),
  description text not null default '' check (char_length(description) <= 300),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (formation_id, user_id) references public.formations (id, user_id) on delete cascade
);
create index subjects_user_idx on public.subjects (user_id);
create index subjects_formation_idx on public.subjects (formation_id);

/* ---------- materiais ---------- */
create table public.materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid not null,
  title text not null check (char_length(title) between 2 and 100),
  type text not null check (type in ('pdf','slides','notas','exercicios','imagem','link','outro')),
  description text not null default '' check (char_length(description) <= 500),
  url text not null default '' check (url = '' or url ~* '^https?://[^\s]+$'),
  remind date,
  done boolean not null default false,
  file_path text,
  file_name text,
  file_size bigint check (file_size is null or file_size between 0 and 26214400),
  file_type text,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete cascade,
  check (file_path is null or file_path like user_id::text || '/%')
);
create index materials_user_idx on public.materials (user_id);
create index materials_subject_idx on public.materials (subject_id);

/* ---------- resumos, flashcards e questões (disciplina opcional) ---------- */
create table public.summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid,
  title text not null check (char_length(title) between 2 and 100),
  body text not null check (char_length(body) between 5 and 5000),
  created_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
create index summaries_user_idx on public.summaries (user_id);
create index summaries_subject_idx on public.summaries (subject_id);

create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid,
  front text not null check (char_length(front) between 2 and 300),
  back text not null check (char_length(back) between 1 and 500),
  known boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
create index flashcards_user_idx on public.flashcards (user_id);
create index flashcards_subject_idx on public.flashcards (subject_id);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  subject_id uuid,
  text text not null check (char_length(text) between 5 and 400),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 4),
  correct int not null check (correct between 0 and 3),
  created_at timestamptz not null default now(),
  check (correct < jsonb_array_length(options)),
  foreign key (subject_id, user_id) references public.subjects (id, user_id) on delete set null (subject_id)
);
create index questions_user_idx on public.questions (user_id);
create index questions_subject_idx on public.questions (subject_id);

/* ---------- RLS: cada usuário só acessa as próprias linhas ---------- */
alter table public.profiles enable row level security;
alter table public.formations enable row level security;
alter table public.subjects enable row level security;
alter table public.materials enable row level security;
alter table public.summaries enable row level security;
alter table public.flashcards enable row level security;
alter table public.questions enable row level security;

create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['formations','subjects','materials','summaries','flashcards','questions'] loop
    execute format('create policy %I on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t || '_own', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;
grant select, insert, update, delete on all tables in schema public to service_role; -- usado só pela Edge Function auth-helper
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.formations, public.subjects, public.materials,
  public.summaries, public.flashcards, public.questions to authenticated;

/* ---------- novo usuário: cria perfil (e a primeira formação, se informada) ---------- */
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_fname text := btrim(coalesce(new.raw_user_meta_data #>> '{first_formation,name}', ''));
  v_fkind text := coalesce(new.raw_user_meta_data #>> '{first_formation,kind}', '');
  v_fperiod int;
begin
  insert into public.profiles (id, username, accepted_terms_at)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    case when new.raw_user_meta_data ->> 'accepted_terms' = 'true' then now() end
  );
  begin
    v_fperiod := (new.raw_user_meta_data #>> '{first_formation,period}')::int;
  exception when others then
    v_fperiod := null;
  end;
  if char_length(v_fname) between 2 and 80
     and v_fkind in ('graduacao','tecnico','pos','outro')
     and v_fperiod between 1 and 12 then
    insert into public.formations (user_id, name, kind, period) values (new.id, v_fname, v_fkind, v_fperiod);
  end if;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

/* ---------- armazenamento de arquivos (bucket privado, pasta = id do usuário) ---------- */
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('materials', 'materials', false, 26214400, array[
  'application/pdf','image/png','image/jpeg','image/gif','image/webp',
  'application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain','text/csv','application/zip'
])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy materials_files_select on storage.objects for select to authenticated
  using (bucket_id = 'materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy materials_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy materials_files_update on storage.objects for update to authenticated
  using (bucket_id = 'materials' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy materials_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'materials' and (storage.foldername(name))[1] = (select auth.uid())::text);
