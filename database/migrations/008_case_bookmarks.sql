-- ============================================================================
-- CASE ZERO — Migration 008: Case Bookmarks ("Save for Later")
-- ============================================================================
-- Execute in the Supabase SQL Editor after database/schema.sql.
-- ============================================================================

create table if not exists public.case_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  case_id uuid not null references public.cases(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, case_id)
);

create index if not exists idx_case_bookmarks_user_id on public.case_bookmarks(user_id);

alter table public.case_bookmarks enable row level security;

drop policy if exists "case_bookmarks_select_own" on public.case_bookmarks;
create policy "case_bookmarks_select_own"
  on public.case_bookmarks for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "case_bookmarks_insert_own" on public.case_bookmarks;
create policy "case_bookmarks_insert_own"
  on public.case_bookmarks for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "case_bookmarks_delete_own" on public.case_bookmarks;
create policy "case_bookmarks_delete_own"
  on public.case_bookmarks for delete
  to authenticated
  using (auth.uid() = user_id);
