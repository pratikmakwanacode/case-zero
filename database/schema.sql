-- ============================================================================
-- CASE ZERO — Supabase PostgreSQL Schema & Security Isolation
-- ============================================================================
-- Execute this file FIRST in the Supabase SQL Editor, followed by:
--   database/seed-cases.sql
--
-- Notes:
--   - Uses pgcrypto for gen_random_uuid().
--   - Enables Row Level Security (RLS) on every public table.
--   - Blocks ALL direct access to case_rubrics and case_clue_links for
--     `anon` and `authenticated` roles. Only the backend `service_role`
--     (which bypasses RLS) can read hidden solutions and progressive hints.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 User investigator profiles (linked 1:1 to Supabase Auth users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  investigator_rank text not null default 'Junior Analyst',
  created_at timestamptz not null default now()
);

-- 1.2 Case dossiers (public metadata visible to authenticated learners)
create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  difficulty text not null check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  briefing text not null,
  objective text not null,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now()
);

-- 1.3 Evidence items belonging to a case
create table if not exists public.evidence (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  title text not null,
  evidence_type text not null check (
    evidence_type in ('document', 'log', 'email', 'report', 'record', 'transcript', 'data', 'image', 'timeline')
  ),
  content text not null,
  display_order integer not null default 0
);

-- 1.4 Canonical clue links (PRIVATE — service_role ONLY)
create table if not exists public.case_clue_links (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  source_evidence_id uuid not null references public.evidence(id) on delete cascade,
  target_evidence_id uuid not null references public.evidence(id) on delete cascade,
  relationship_type text not null,
  constraint case_clue_links_distinct_evidence check (source_evidence_id <> target_evidence_id),
  constraint case_clue_links_unique_edge unique (case_id, source_evidence_id, target_evidence_id)
);

-- 1.5 Scoring rubrics, expected signals, hints, and solutions (PRIVATE — service_role ONLY)
create table if not exists public.case_rubrics (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  criterion text not null,
  weight numeric(5, 2) not null check (weight > 0 and weight <= 100),
  expected_signals jsonb not null default '[]'::jsonb,
  private_answer_data jsonb not null default '{}'::jsonb,
  constraint case_rubrics_unique_criterion unique (case_id, criterion)
);

-- 1.6 Learner investigation sessions
create table if not exists public.investigations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  case_id uuid not null references public.cases(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'submitted', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 1.7 Telemetry / event log for an investigation
create table if not exists public.investigation_events (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null references public.investigations(id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 1.8 Free-form investigation notes (one notepad per investigation)
create table if not exists public.investigation_notes (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null unique references public.investigations(id) on delete cascade,
  note_text text not null default '',
  updated_at timestamptz not null default now()
);

-- 1.9 Learner-created clue connections
create table if not exists public.clue_connections (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null references public.investigations(id) on delete cascade,
  evidence_a_id uuid not null references public.evidence(id) on delete cascade,
  evidence_b_id uuid not null references public.evidence(id) on delete cascade,
  user_label text not null default '',
  created_at timestamptz not null default now(),
  constraint clue_connections_distinct_evidence check (evidence_a_id <> evidence_b_id)
);

-- 1.10 Socratic mentor conversation log
create table if not exists public.mentor_interactions (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null references public.investigations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  message text not null,
  model text,
  hint_level integer not null default 0 check (hint_level >= 0 and hint_level <= 5),
  created_at timestamptz not null default now()
);

-- 1.11 Final verdict submissions (one submission per investigation)
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  investigation_id uuid not null unique references public.investigations(id) on delete cascade,
  verdict text not null,
  explanation text not null,
  selected_evidence_ids jsonb not null default '[]'::jsonb,
  submitted_at timestamptz not null default now()
);

-- 1.12 Automated / rubric evaluations (one evaluation per submission)
create table if not exists public.evaluations (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null unique references public.submissions(id) on delete cascade,
  total_score numeric(5, 2) not null check (total_score >= 0 and total_score <= 100),
  criterion_scores jsonb not null default '{}'::jsonb,
  feedback jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 1.13 Aggregated per-user investigator skill scores
create table if not exists public.skill_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  skill_name text not null,
  score numeric(5, 2) not null default 0 check (score >= 0 and score <= 100),
  evidence_count integer not null default 0 check (evidence_count >= 0),
  updated_at timestamptz not null default now(),
  constraint skill_scores_unique_user_skill unique (user_id, skill_name)
);

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

create index if not exists idx_evidence_case_id
  on public.evidence(case_id, display_order);

create index if not exists idx_case_clue_links_case_id
  on public.case_clue_links(case_id);

create index if not exists idx_case_rubrics_case_id
  on public.case_rubrics(case_id);

create index if not exists idx_investigations_user_id
  on public.investigations(user_id);

create index if not exists idx_investigations_case_id
  on public.investigations(case_id);

create index if not exists idx_investigation_events_investigation_id
  on public.investigation_events(investigation_id, created_at desc);

create index if not exists idx_clue_connections_investigation_id
  on public.clue_connections(investigation_id);

create index if not exists idx_mentor_interactions_investigation_id
  on public.mentor_interactions(investigation_id, created_at asc);

create index if not exists idx_skill_scores_user_id
  on public.skill_scores(user_id);

-- ============================================================================
-- 3. TIMESTAMP HELPERS
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_investigation_notes_updated_at on public.investigation_notes;
create trigger trg_investigation_notes_updated_at
  before update on public.investigation_notes
  for each row execute function public.set_updated_at();

drop trigger if exists trg_skill_scores_updated_at on public.skill_scores;
create trigger trg_skill_scores_updated_at
  before update on public.skill_scores
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.cases enable row level security;
alter table public.evidence enable row level security;
alter table public.case_clue_links enable row level security;
alter table public.case_rubrics enable row level security;
alter table public.investigations enable row level security;
alter table public.investigation_events enable row level security;
alter table public.investigation_notes enable row level security;
alter table public.clue_connections enable row level security;
alter table public.mentor_interactions enable row level security;
alter table public.submissions enable row level security;
alter table public.evaluations enable row level security;
alter table public.skill_scores enable row level security;

-- Explicitly revoke direct access on private solution/hint tables
revoke all on table public.case_clue_links from anon, authenticated;
revoke all on table public.case_rubrics from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4.1 profiles: authenticated users can read/write ONLY their own profile
-- ----------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own"
  on public.profiles for delete
  to authenticated
  using (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- 4.2 cases: authenticated users can read published cases only
-- ----------------------------------------------------------------------------
drop policy if exists "cases_select_published" on public.cases;
create policy "cases_select_published"
  on public.cases for select
  to authenticated
  using (status = 'published');

-- ----------------------------------------------------------------------------
-- 4.3 evidence: authenticated users can read evidence of published cases only
-- ----------------------------------------------------------------------------
drop policy if exists "evidence_select_published_cases" on public.evidence;
create policy "evidence_select_published_cases"
  on public.evidence for select
  to authenticated
  using (
    exists (
      select 1
      from public.cases c
      where c.id = evidence.case_id
        and c.status = 'published'
    )
  );

-- ----------------------------------------------------------------------------
-- 4.4 case_clue_links & case_rubrics: EXPLICIT DENY for anon & authenticated
--     Only backend service_role (which bypasses RLS) may access these tables.
-- ----------------------------------------------------------------------------
drop policy if exists "case_clue_links_deny_all" on public.case_clue_links;
create policy "case_clue_links_deny_all"
  on public.case_clue_links for all
  to anon, authenticated
  using (false)
  with check (false);

drop policy if exists "case_rubrics_deny_all" on public.case_rubrics;
create policy "case_rubrics_deny_all"
  on public.case_rubrics for all
  to anon, authenticated
  using (false)
  with check (false);

-- ----------------------------------------------------------------------------
-- 4.5 investigations: users can read/write ONLY their own investigations
-- ----------------------------------------------------------------------------
drop policy if exists "investigations_select_own" on public.investigations;
create policy "investigations_select_own"
  on public.investigations for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "investigations_insert_own" on public.investigations;
create policy "investigations_insert_own"
  on public.investigations for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "investigations_update_own" on public.investigations;
create policy "investigations_update_own"
  on public.investigations for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "investigations_delete_own" on public.investigations;
create policy "investigations_delete_own"
  on public.investigations for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4.6 investigation_events: scoped to own investigations
-- ----------------------------------------------------------------------------
drop policy if exists "investigation_events_select_own" on public.investigation_events;
create policy "investigation_events_select_own"
  on public.investigation_events for select
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_events.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "investigation_events_insert_own" on public.investigation_events;
create policy "investigation_events_insert_own"
  on public.investigation_events for insert
  to authenticated
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_events.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "investigation_events_update_own" on public.investigation_events;
create policy "investigation_events_update_own"
  on public.investigation_events for update
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_events.investigation_id
        and i.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_events.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "investigation_events_delete_own" on public.investigation_events;
create policy "investigation_events_delete_own"
  on public.investigation_events for delete
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_events.investigation_id
        and i.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 4.7 investigation_notes: scoped to own investigations
-- ----------------------------------------------------------------------------
drop policy if exists "investigation_notes_select_own" on public.investigation_notes;
create policy "investigation_notes_select_own"
  on public.investigation_notes for select
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_notes.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "investigation_notes_insert_own" on public.investigation_notes;
create policy "investigation_notes_insert_own"
  on public.investigation_notes for insert
  to authenticated
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_notes.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "investigation_notes_update_own" on public.investigation_notes;
create policy "investigation_notes_update_own"
  on public.investigation_notes for update
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_notes.investigation_id
        and i.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_notes.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "investigation_notes_delete_own" on public.investigation_notes;
create policy "investigation_notes_delete_own"
  on public.investigation_notes for delete
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = investigation_notes.investigation_id
        and i.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 4.8 clue_connections: scoped to own investigations
-- ----------------------------------------------------------------------------
drop policy if exists "clue_connections_select_own" on public.clue_connections;
create policy "clue_connections_select_own"
  on public.clue_connections for select
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = clue_connections.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "clue_connections_insert_own" on public.clue_connections;
create policy "clue_connections_insert_own"
  on public.clue_connections for insert
  to authenticated
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = clue_connections.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "clue_connections_update_own" on public.clue_connections;
create policy "clue_connections_update_own"
  on public.clue_connections for update
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = clue_connections.investigation_id
        and i.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = clue_connections.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "clue_connections_delete_own" on public.clue_connections;
create policy "clue_connections_delete_own"
  on public.clue_connections for delete
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = clue_connections.investigation_id
        and i.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 4.9 mentor_interactions: scoped to own investigations
-- ----------------------------------------------------------------------------
drop policy if exists "mentor_interactions_select_own" on public.mentor_interactions;
create policy "mentor_interactions_select_own"
  on public.mentor_interactions for select
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = mentor_interactions.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "mentor_interactions_insert_own" on public.mentor_interactions;
create policy "mentor_interactions_insert_own"
  on public.mentor_interactions for insert
  to authenticated
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = mentor_interactions.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "mentor_interactions_update_own" on public.mentor_interactions;
create policy "mentor_interactions_update_own"
  on public.mentor_interactions for update
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = mentor_interactions.investigation_id
        and i.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = mentor_interactions.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "mentor_interactions_delete_own" on public.mentor_interactions;
create policy "mentor_interactions_delete_own"
  on public.mentor_interactions for delete
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = mentor_interactions.investigation_id
        and i.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 4.10 submissions: scoped to own investigations
-- ----------------------------------------------------------------------------
drop policy if exists "submissions_select_own" on public.submissions;
create policy "submissions_select_own"
  on public.submissions for select
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = submissions.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "submissions_insert_own" on public.submissions;
create policy "submissions_insert_own"
  on public.submissions for insert
  to authenticated
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = submissions.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "submissions_update_own" on public.submissions;
create policy "submissions_update_own"
  on public.submissions for update
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = submissions.investigation_id
        and i.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.investigations i
      where i.id = submissions.investigation_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "submissions_delete_own" on public.submissions;
create policy "submissions_delete_own"
  on public.submissions for delete
  to authenticated
  using (
    exists (
      select 1 from public.investigations i
      where i.id = submissions.investigation_id
        and i.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 4.11 evaluations: scoped to own submissions -> own investigations
-- ----------------------------------------------------------------------------
drop policy if exists "evaluations_select_own" on public.evaluations;
create policy "evaluations_select_own"
  on public.evaluations for select
  to authenticated
  using (
    exists (
      select 1
      from public.submissions s
      join public.investigations i on i.id = s.investigation_id
      where s.id = evaluations.submission_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "evaluations_insert_own" on public.evaluations;
create policy "evaluations_insert_own"
  on public.evaluations for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.submissions s
      join public.investigations i on i.id = s.investigation_id
      where s.id = evaluations.submission_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "evaluations_update_own" on public.evaluations;
create policy "evaluations_update_own"
  on public.evaluations for update
  to authenticated
  using (
    exists (
      select 1
      from public.submissions s
      join public.investigations i on i.id = s.investigation_id
      where s.id = evaluations.submission_id
        and i.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.submissions s
      join public.investigations i on i.id = s.investigation_id
      where s.id = evaluations.submission_id
        and i.user_id = auth.uid()
    )
  );

drop policy if exists "evaluations_delete_own" on public.evaluations;
create policy "evaluations_delete_own"
  on public.evaluations for delete
  to authenticated
  using (
    exists (
      select 1
      from public.submissions s
      join public.investigations i on i.id = s.investigation_id
      where s.id = evaluations.submission_id
        and i.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 4.12 skill_scores: authenticated users can read/write ONLY their own scores
-- ----------------------------------------------------------------------------
drop policy if exists "skill_scores_select_own" on public.skill_scores;
create policy "skill_scores_select_own"
  on public.skill_scores for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "skill_scores_insert_own" on public.skill_scores;
create policy "skill_scores_insert_own"
  on public.skill_scores for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "skill_scores_update_own" on public.skill_scores;
create policy "skill_scores_update_own"
  on public.skill_scores for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "skill_scores_delete_own" on public.skill_scores;
create policy "skill_scores_delete_own"
  on public.skill_scores for delete
  to authenticated
  using (auth.uid() = user_id);
