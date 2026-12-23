-- =============================================================================
-- CASE ZERO — Demo / Judge Account Confirmation SQL Fallback
-- =============================================================================
-- Run this in Supabase SQL Editor if you want to confirm the demo/judge
-- account and existing unconfirmed test accounts immediately.
-- =============================================================================

UPDATE auth.users
SET email_confirmed_at = NOW()
WHERE email IN (
  'demo.codex01@example.com',
  'pratikmak4590@gmail.com'
)
  AND email_confirmed_at IS NULL;
