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

-- ============================================================================
-- PHẦN MỞ RỘNG ĐA PHÂN HỆ: PERSONAL KNOWLEDGE & LEARNING ENGINE (kb_*)
-- Hỗ trợ Thẩm định giá (domain_id = 'valuation') và mọi môn học mới về sau
-- ============================================================================

-- 6. Bảng kb_topics: Cây danh mục Cấp 2 -> Cấp 3 điều khiển theo template_kind
create table if not exists public.kb_topics (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  domain_id text not null default 'valuation',
  slug text not null,
  parent_slug text,
  tab_group text not null,
  template_kind text not null default 'theory-practice',
  asset_type text,
  title text not null,
  description text default '',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  is_seed boolean not null default false,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id),
  unique (user_id, domain_id, slug)
);

create index if not exists idx_kb_topics_sync on public.kb_topics(user_id, domain_id, updated_at);
alter table public.kb_topics enable row level security;
grant select, insert, update, delete on table public.kb_topics to authenticated;

drop policy if exists "Users manage own kb_topics" on public.kb_topics;
create policy "Users manage own kb_topics"
  on public.kb_topics
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. Bảng kb_references: Kho Luật, Nghị định, Thông tư, Chuẩn mực, Nguyên lý, Công thức, Ký hiệu
create table if not exists public.kb_references (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  domain_id text not null default 'valuation',
  code text not null,
  ref_type text not null default 'law',
  doc_number text default '',
  effective_status text not null default 'active',
  symbol_notation text default '',
  title text not null,
  summary_md text default '',
  content_md text default '',
  related_ref_codes jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_seed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id),
  unique (user_id, domain_id, code)
);

create index if not exists idx_kb_references_sync on public.kb_references(user_id, domain_id, updated_at);
alter table public.kb_references enable row level security;
grant select, insert, update, delete on table public.kb_references to authenticated;

drop policy if exists "Users manage own kb_references" on public.kb_references;
create policy "Users manage own kb_references"
  on public.kb_references
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 8. Bảng kb_lessons: Bài học Lý thuyết (Markdown + LaTeX + Ảnh + ref_ids)
create table if not exists public.kb_lessons (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  domain_id text not null default 'valuation',
  topic_slug text not null,
  approach text not null default 'general',
  method_tag text default '',
  title text not null,
  summary_md text default '',
  content_md text not null default '',
  ref_ids jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_seed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create index if not exists idx_kb_lessons_sync on public.kb_lessons(user_id, domain_id, updated_at);
create index if not exists idx_kb_lessons_topic on public.kb_lessons(user_id, domain_id, topic_slug);
alter table public.kb_lessons enable row level security;
grant select, insert, update, delete on table public.kb_lessons to authenticated;

drop policy if exists "Users manage own kb_lessons" on public.kb_lessons;
create policy "Users manage own kb_lessons"
  on public.kb_lessons
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 9. Bảng kb_exercises: Ngân hàng Bài tập (Trắc nghiệm MCQ, Tự luận Essay, Tương tác)
create table if not exists public.kb_exercises (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  domain_id text not null default 'valuation',
  topic_slug text not null,
  type text not null default 'mcq',
  approach text not null default 'general',
  method_tag text default '',
  difficulty smallint not null default 2,
  source_label text default '',
  question_md text not null,
  options jsonb not null default '{}'::jsonb,
  correct_answer text default '',
  solution_md text not null default '',
  ref_ids jsonb not null default '[]'::jsonb,
  interactive_payload jsonb,
  sort_order integer not null default 0,
  is_seed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create index if not exists idx_kb_exercises_sync on public.kb_exercises(user_id, domain_id, updated_at);
create index if not exists idx_kb_exercises_topic on public.kb_exercises(user_id, domain_id, topic_slug);
alter table public.kb_exercises enable row level security;
grant select, insert, update, delete on table public.kb_exercises to authenticated;

drop policy if exists "Users manage own kb_exercises" on public.kb_exercises;
create policy "Users manage own kb_exercises"
  on public.kb_exercises
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 10. Bảng kb_models: Khung cấu hình & Kịch bản bảng tính mô hình hóa (DCF, So sánh, Hao mòn...)
create table if not exists public.kb_models (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  domain_id text not null default 'valuation',
  topic_slug text not null,
  asset_type text default '',
  model_kind text not null,
  title text not null,
  schema_json jsonb not null default '{}'::jsonb,
  saved_scenarios_json jsonb not null default '[]'::jsonb,
  is_seed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create index if not exists idx_kb_models_sync on public.kb_models(user_id, domain_id, updated_at);
alter table public.kb_models enable row level security;
grant select, insert, update, delete on table public.kb_models to authenticated;

drop policy if exists "Users manage own kb_models" on public.kb_models;
create policy "Users manage own kb_models"
  on public.kb_models
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 11. Bảng kb_user_progress: Sổ tay lỗi sai (is_wrong tự động + is_marked thủ công + ghi chú)
create table if not exists public.kb_user_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  domain_id text not null default 'valuation',
  exercise_id text not null,
  is_wrong boolean not null default false,
  is_marked boolean not null default false,
  attempts integer not null default 0,
  wrong_count integer not null default 0,
  last_answer text default '',
  personal_note text default '',
  last_practiced_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id),
  unique (user_id, domain_id, exercise_id)
);

create index if not exists idx_kb_progress_sync on public.kb_user_progress(user_id, domain_id, updated_at);
alter table public.kb_user_progress enable row level security;
grant select, insert, update, delete on table public.kb_user_progress to authenticated;

drop policy if exists "Users manage own kb_user_progress" on public.kb_user_progress;
create policy "Users manage own kb_user_progress"
  on public.kb_user_progress
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 12. Bảng kb_exam_sessions: Phiên thi thử Mock Exam (lưu nháp F5 + lịch sử điểm thi)
create table if not exists public.kb_exam_sessions (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null,
  domain_id text not null default 'valuation',
  title text not null,
  status text not null default 'in-progress',
  config_json jsonb not null default '{}'::jsonb,
  question_ids jsonb not null default '[]'::jsonb,
  answers_json jsonb not null default '{}'::jsonb,
  result_json jsonb,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null default now(),
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (user_id, id)
);

create index if not exists idx_kb_exams_sync on public.kb_exam_sessions(user_id, domain_id, updated_at);
alter table public.kb_exam_sessions enable row level security;
grant select, insert, update, delete on table public.kb_exam_sessions to authenticated;

drop policy if exists "Users manage own kb_exam_sessions" on public.kb_exam_sessions;
create policy "Users manage own kb_exam_sessions"
  on public.kb_exam_sessions
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 13. Supabase Storage Bucket cho Hình ảnh học liệu (sơ đồ dòng tiền, bảng tính...)
insert into storage.buckets (id, name, public)
values ('valuation-media', 'valuation-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read valuation-media" on storage.objects;
create policy "Public read valuation-media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'valuation-media');

drop policy if exists "Users upload own valuation-media" on storage.objects;
create policy "Users upload own valuation-media"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'valuation-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update own valuation-media" on storage.objects;
create policy "Users update own valuation-media"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'valuation-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete own valuation-media" on storage.objects;
create policy "Users delete own valuation-media"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'valuation-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
