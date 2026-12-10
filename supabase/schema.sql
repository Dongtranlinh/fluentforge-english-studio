-- ============================================================================
-- FluentForge English Studio — Supabase PostgreSQL Schema, Grants & RLS Policies
-- An toàn để chạy lại nhiều lần trong Supabase Dashboard -> SQL Editor
-- ============================================================================

grant usage on schema public to anon, authenticated;

-- 1. Snapshot tổng thể giúp đồng bộ nhanh toàn bộ trạng thái app
create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state_json jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_workspaces enable row level security;
grant select, insert, update, delete on table public.user_workspaces to authenticated;

drop policy if exists "Users manage own workspace" on public.user_workspaces;
create policy "Users manage own workspace"
  on public.user_workspaces
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Bảng Topics (bao gồm cả Topic tự động tạo từ Thinking Studio)
create table if not exists public.topics (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null default 'course-english',
  title text not null,
  description text default '',
  category text not null default 'custom',
  color text not null default '#2563eb',
  source_session_id text,
  created_at timestamptz not null default now()
);

alter table public.topics
  add column if not exists course_id text not null default 'course-english';

alter table public.topics
  add column if not exists srs_schedule jsonb;

alter table public.topics enable row level security;
grant select, insert, update, delete on table public.topics to authenticated;

drop policy if exists "Users manage own topics" on public.topics;
create policy "Users manage own topics"
  on public.topics
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Bảng Vocab Cards (Flashcard + Spaced Repetition SM-2)
create table if not exists public.vocab_cards (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null,
  word text not null,
  phonetic text default '',
  part_of_speech text default 'noun',
  definition_en text default '',
  meaning text not null default '',
  example text default '',
  example_translation text default '',
  collocations jsonb default '[]'::jsonb,
  synonyms jsonb default '[]'::jsonb,
  ease_factor numeric(4,2) not null default 2.50,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  next_review_at timestamptz not null default now(),
  total_reviews integer not null default 0,
  correct_count integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.vocab_cards
  add column if not exists definition_en text default '';

alter table public.vocab_cards
  add column if not exists synonyms jsonb default '[]'::jsonb;

create index if not exists idx_vocab_cards_user_topic on public.vocab_cards(user_id, topic_id);
alter table public.vocab_cards enable row level security;
grant select, insert, update, delete on table public.vocab_cards to authenticated;

drop policy if exists "Users manage own vocab_cards" on public.vocab_cards;
create policy "Users manage own vocab_cards"
  on public.vocab_cards
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Bảng Thinking Sessions (Luyện tư duy tiếng Anh: Input -> Note từ -> Speak -> Rewrite)
create table if not exists public.thinking_sessions (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  source_type text not null,
  source_url text default '',
  content_text text default '',
  linked_topic_id text not null,
  speak_transcript text default '',
  speak_duration_sec integer not null default 0,
  rewrite_text text default '',
  ai_feedback text,
  annotations jsonb default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.thinking_sessions
  add column if not exists annotations jsonb default '[]'::jsonb;

alter table public.thinking_sessions
  add column if not exists status text default 'in-progress';

alter table public.thinking_sessions enable row level security;
grant select, insert, update, delete on table public.thinking_sessions to authenticated;

drop policy if exists "Users manage own thinking_sessions" on public.thinking_sessions;
create policy "Users manage own thinking_sessions"
  on public.thinking_sessions
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Bảng Study Tasks (Tổng sắp xếp lịch học: Ôn thẻ + Luyện tư duy + Luyện dịch + Luyện nghe)
create table if not exists public.study_tasks (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  pillar text not null default 'flashcard',
  date text not null,
  start_time text,
  duration_min integer not null default 15,
  target_id text,
  sub_mode text,
  notes text,
  repeat_days jsonb default '[]'::jsonb,
  completed_dates jsonb default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.study_tasks enable row level security;
grant select, insert, update, delete on table public.study_tasks to authenticated;

drop policy if exists "Users manage own study_tasks" on public.study_tasks;
create policy "Users manage own study_tasks"
  on public.study_tasks
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
