-- ============================================================================
-- CASE ZERO — Migration 002: Admin Role & Case Authoring Support
-- ============================================================================
-- Execute in the Supabase SQL Editor after database/schema.sql.
-- To promote a user to admin:
--   update public.profiles set role = 'admin' where id = '<USER_UUID>';
-- ============================================================================

alter table public.profiles
  add column if not exists role text not null default 'investigator'
  check (role in ('investigator', 'admin'));
