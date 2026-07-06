-- DeepWorkDesk database schema.
--
-- Run this once in the Supabase SQL editor for a new project. Every table is
-- scoped to the signed in user with row level security, so a user only ever
-- sees their own sessions, summaries and goals.

create extension if not exists "uuid-ossp";

-- ---------------------------------------------------------------------------
-- Profiles and preferences
-- ---------------------------------------------------------------------------
create table user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  updated_at timestamptz default now(),
  -- Work context. work_type stays null until onboarding is finished, which is
  -- how the app knows whether to send someone through onboarding first.
  work_type text check (work_type in ('remote_employee', 'freelancer', 'student', 'founder', 'other')),
  typical_work_hours integer default 8,
  work_start_time text default '09:00',
  work_end_time text default '18:00',
  -- Timer preferences
  session_duration_minutes integer default 25,
  short_break_minutes integer default 5,
  long_break_minutes integer default 15,
  sessions_per_cycle integer default 4,
  -- Goals
  daily_focus_goal_minutes integer default 240,   -- 4 hours of deep work per day
  -- Ambient
  preferred_ambient text default 'none'           -- 'none', 'rain', 'cafe', 'white_noise', 'brown_noise'
);

-- ---------------------------------------------------------------------------
-- Work sessions
-- ---------------------------------------------------------------------------
create table work_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null,
  ended_at timestamptz,
  planned_duration_minutes integer not null,
  actual_duration_minutes integer,              -- computed on session end
  -- Intent (set before starting)
  project text,
  task_description text not null,
  success_criteria text,                        -- what does "done" look like?
  session_type text default 'focus' check (session_type in ('focus', 'admin', 'meeting', 'creative', 'learning')),
  -- Outcome (logged after)
  focus_rating integer check (focus_rating between 1 and 5),
  task_completed boolean,
  completion_notes text,
  -- Environment
  location text check (location in ('home', 'office', 'cafe', 'coworking', 'other')),
  ambient_used text,
  device text,                                  -- 'laptop', 'desktop', 'phone'
  -- Interruptions
  interruption_count integer default 0,
  interruption_types text[] default '{}'        -- ['social_media', 'email', 'colleague', 'phone', 'other']
);

-- ---------------------------------------------------------------------------
-- Daily summaries (one per user per day)
-- ---------------------------------------------------------------------------
create table daily_summaries (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  summary_date date not null,
  generated_at timestamptz default now(),
  -- Computed stats
  total_focus_minutes integer not null,
  session_count integer not null,
  avg_focus_rating numeric,
  tasks_completed integer,
  sessions_data jsonb not null,
  -- AI review
  ai_summary text,
  ai_suggestions text[],
  unique(user_id, summary_date)
);

-- ---------------------------------------------------------------------------
-- Focus goals
-- ---------------------------------------------------------------------------
create table focus_goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  goal_type text check (goal_type in ('daily', 'weekly', 'project')),
  target_minutes integer,
  project text,
  deadline date,
  is_achieved boolean default false
);

-- Indexes
create index idx_sessions_user_date on work_sessions(user_id, started_at desc);
create index idx_sessions_project on work_sessions(user_id, project, started_at);
create index idx_summaries_user on daily_summaries(user_id, summary_date desc);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table user_profiles enable row level security;
alter table work_sessions enable row level security;
alter table daily_summaries enable row level security;
alter table focus_goals enable row level security;

create policy "own_profile" on user_profiles for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_sessions" on work_sessions for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_summaries" on daily_summaries for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own_goals" on focus_goals for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
