-- ============================================================================
-- CASE ZERO — One-Click Demo User Reset Script
-- ============================================================================
-- Run this in the Supabase SQL Editor right before a live presentation to
-- reset all progress for your demo presenter account back to a clean slate.
--
-- Instructions:
--   1. Find your demo user's UUID in Supabase: Authentication -> Users.
--   2. Replace the placeholder UUID below with your demo user's UUID.
--   3. Execute this script.
-- ============================================================================

do $$
declare
  v_demo_user_id uuid := '00000000-0000-0000-0000-000000000000';
begin
  if v_demo_user_id = '00000000-0000-0000-0000-000000000000' then
    raise exception 'Replace v_demo_user_id with your real demo user UUID from Supabase Authentication -> Users.';
  end if;

  -- Delete evaluations linked to the demo user's submissions
  delete from public.evaluations e
  using public.submissions s, public.investigations i
  where e.submission_id = s.id
    and s.investigation_id = i.id
    and i.user_id = v_demo_user_id;

  -- Delete submissions linked to the demo user's investigations
  delete from public.submissions s
  using public.investigations i
  where s.investigation_id = i.id
    and i.user_id = v_demo_user_id;

  -- Delete mentor interactions, clue connections, notes, and events
  delete from public.mentor_interactions m
  using public.investigations i
  where m.investigation_id = i.id
    and i.user_id = v_demo_user_id;

  delete from public.clue_connections c
  using public.investigations i
  where c.investigation_id = i.id
    and i.user_id = v_demo_user_id;

  delete from public.investigation_notes n
  using public.investigations i
  where n.investigation_id = i.id
    and i.user_id = v_demo_user_id;

  delete from public.investigation_events ev
  using public.investigations i
  where ev.investigation_id = i.id
    and i.user_id = v_demo_user_id;

  -- Delete investigations and skill scores
  delete from public.investigations
  where user_id = v_demo_user_id;

  delete from public.skill_scores
  where user_id = v_demo_user_id;

  -- Reset investigator rank back to starting tier
  update public.profiles
  set investigator_rank = 'Junior Analyst'
  where id = v_demo_user_id;
end $$;
