-- ============================================================================
-- CASE ZERO — Migration 006: Achievements & Investigator Badges
-- ============================================================================
-- Execute in the Supabase SQL Editor after database/schema.sql.
-- ============================================================================

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  description text not null,
  icon text not null,
  category text not null
);

create table if not exists public.user_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create index if not exists idx_user_achievements_user_id on public.user_achievements(user_id);

alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;

drop policy if exists "achievements_select_authenticated" on public.achievements;
create policy "achievements_select_authenticated"
  on public.achievements for select
  to authenticated
  using (true);

drop policy if exists "user_achievements_select_own" on public.user_achievements;
create policy "user_achievements_select_own"
  on public.user_achievements for select
  to authenticated
  using (auth.uid() = user_id);

-- Seed 6 transparent, learning-focused practice badges (idempotent)
insert into public.achievements (id, code, title, description, icon, category)
values
  (
    '60000000-0000-4000-8000-000000000001',
    'FIRST_CASE',
    'First Case Closed',
    'Submitted your first evidence-backed verdict in CASE ZERO.',
    'Award',
    'Milestone'
  ),
  (
    '60000000-0000-4000-8000-000000000002',
    'EVIDENCE_HUNTER',
    'Evidence First',
    'Cited 100% of required key evidence items in a case submission.',
    'FileCheck',
    'Rigor'
  ),
  (
    '60000000-0000-4000-8000-000000000003',
    'NO_HINT_SOLVER',
    'Independent Thinker',
    'Closed a case without requesting any progressive hints (hint level 0).',
    'Compass',
    'Autonomy'
  ),
  (
    '60000000-0000-4000-8000-000000000004',
    'CLUE_CONNECTOR',
    'Pattern Finder',
    'Mapped 3 or more clue relationships on the Evidence Board in a single case.',
    'GitBranch',
    'Synthesis'
  ),
  (
    '60000000-0000-4000-8000-000000000005',
    'MULTI_CATEGORY',
    'Cross-Disciplinary Analyst',
    'Completed investigations across 2 or more distinct mystery categories.',
    'Layers',
    'Breadth'
  ),
  (
    '60000000-0000-4000-8000-000000000006',
    'CONSISTENT_STREAK',
    'Dedicated Investigator',
    'Practiced investigative reasoning across 3 consecutive UTC days.',
    'Flame',
    'Consistency'
  )
on conflict (code) do nothing;
