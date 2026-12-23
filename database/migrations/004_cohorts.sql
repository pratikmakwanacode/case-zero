-- ============================================================================
-- CASE ZERO — Migration 004: Educator Cohorts & Classroom Membership
-- ============================================================================
-- Execute in the Supabase SQL Editor after database/schema.sql.
-- ============================================================================

create table if not exists public.cohorts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  educator_id uuid not null references auth.users(id) on delete cascade,
  join_code text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.cohort_members (
  cohort_id uuid not null references public.cohorts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (cohort_id, user_id)
);

create index if not exists idx_cohorts_educator_id on public.cohorts(educator_id);
create index if not exists idx_cohort_members_user_id on public.cohort_members(user_id);

alter table public.cohorts enable row level security;
alter table public.cohort_members enable row level security;

drop policy if exists "cohorts_educator_all" on public.cohorts;
create policy "cohorts_educator_all"
  on public.cohorts for all
  to authenticated
  using (auth.uid() = educator_id)
  with check (auth.uid() = educator_id);

drop policy if exists "cohort_members_select_own_or_educator" on public.cohort_members;
create policy "cohort_members_select_own_or_educator"
  on public.cohort_members for select
  to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.cohorts c
      where c.id = cohort_members.cohort_id
        and c.educator_id = auth.uid()
    )
  );

drop policy if exists "cohort_members_insert_self" on public.cohort_members;
create policy "cohort_members_insert_self"
  on public.cohort_members for insert
  to authenticated
  with check (auth.uid() = user_id);
