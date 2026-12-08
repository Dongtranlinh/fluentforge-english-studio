-- ============================================================================
-- FluentForge English Studio — Supabase PostgreSQL Schema & RLS Policies
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Snapshot tổng thể giúp đồng bộ nhanh toàn bộ trạng thái app
create table if not exists public.user_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state_json jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.user_workspaces enable row level security;

create policy "Users manage own workspace"
  on public.user_workspaces
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. Bảng Topics (bao gồm cả Topic tự động tạo từ Thinking Studio)
create table if not exists public.topics (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text default '',
  category text not null default 'custom',
  color text not null default '#2563eb',
  source_session_id text,
  created_at timestamptz not null default now()
);

alter table public.topics enable row level security;

create policy "Users manage own topics"
  on public.topics
  for all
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
  meaning text not null,
  example text default '',
  example_translation text default '',
  collocations jsonb default '[]'::jsonb,
  ease_factor numeric(4,2) not null default 2.50,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  next_review_at timestamptz not null default now(),
  total_reviews integer not null default 0,
  correct_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_vocab_cards_user_topic on public.vocab_cards(user_id, topic_id);
alter table public.vocab_cards enable row level security;

create policy "Users manage own vocab_cards"
  on public.vocab_cards
  for all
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.thinking_sessions enable row level security;

create policy "Users manage own thinking_sessions"
  on public.thinking_sessions
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
