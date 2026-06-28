-- ============================================================
-- Math Study Guide — initial schema
-- Run this in: Supabase dashboard → SQL Editor → New query → paste → Run
-- ============================================================

-- ── Profiles (mirrors auth.users) ─────────────────────────

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Auto-create profile row when a user signs up
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── Jobs table ─────────────────────────────────────────────

create table if not exists public.jobs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,

  -- Pipeline state
  -- Status values: pending → extracting → classifying → generating → verifying → complete | failed
  status text not null default 'pending'
    check (status in ('pending','extracting','classifying','generating','verifying','complete','failed')),
  stage_detail text,
  error_message text,

  -- Assignment parameters (filled in by student on the form)
  hw_number    text not null,
  course       text not null,
  topic        text not null,
  instructor   text not null,
  term         text not null,
  student_name text,
  textbook     text,
  sections     text,

  -- Input: homework PDF stored in Supabase Storage
  input_ref      text,   -- storage path: homework-uploads/{user_id}/{job_id}/input.pdf
  input_filename text,   -- original filename shown in the UI

  -- Pipeline intermediate output (set after classifying stage)
  problem_mapping jsonb,  -- [{number, statement, type, method, subParts}]

  -- Study guide output — structured JSON rendered by the browser using React + KaTeX.
  -- This is the main Phase 1 deliverable. No PDF needed; students print from the browser.
  study_guide_data jsonb,

  -- Phase 2 placeholders — not implemented yet, kept for future use
  solutions_ref text,
  answers_ref   text,

  -- Attempt gate — student must submit an attempt before unlocking the guide
  attempt_submitted    boolean not null default false,
  attempt_override     boolean not null default false,
  attempt_submitted_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.jobs enable row level security;

create policy "Users can view own jobs"   on public.jobs
  for select using (auth.uid() = user_id);

create policy "Users can insert own jobs" on public.jobs
  for insert with check (auth.uid() = user_id);

create policy "Users can update own jobs" on public.jobs
  for update using (auth.uid() = user_id);

-- Auto-update updated_at timestamp on every change
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists jobs_updated_at on public.jobs;
create trigger jobs_updated_at
  before update on public.jobs
  for each row execute procedure public.set_updated_at();

-- Enable Realtime so the frontend's postgres_changes subscription works
alter publication supabase_realtime add table public.jobs;

-- ── Storage bucket ─────────────────────────────────────────
-- One bucket for homework PDF uploads.
-- Study guides are JSON in the DB (study_guide_data), not files.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'homework-uploads',
  'homework-uploads',
  false,
  20971520,                -- 20 MB max per file
  array['application/pdf']
)
on conflict (id) do nothing;

-- Users may only read/write files inside their own user-id folder
create policy "Users can upload own homework" on storage.objects
  for insert with check (
    bucket_id = 'homework-uploads'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can read own homework" on storage.objects
  for select using (
    bucket_id = 'homework-uploads'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
