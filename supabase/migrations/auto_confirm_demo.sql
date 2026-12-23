-- =============================================================================
-- CASE ZERO — Hackathon Demo / Local Testing Email Auto-Confirm Migration
-- =============================================================================
-- IMPORTANT PRODUCTION WARNING:
-- This migration auto-confirms all new signups on auth.users so hackathon
-- judges and local testers can sign up and log in immediately without waiting
-- for confirmation emails.
--
-- DISABLE / DROP this trigger in strict production when real SMTP email
-- verification is enabled:
--   DROP TRIGGER IF EXISTS trg_auto_confirm_demo_users ON auth.users;
--   DROP FUNCTION IF EXISTS public.auto_confirm_demo_users();
-- =============================================================================

-- 1. Confirm any existing unconfirmed test accounts
UPDATE auth.users
SET email_confirmed_at = NOW()
WHERE email_confirmed_at IS NULL;

-- 2. Trigger function to auto-confirm newly inserted accounts for demo/testing
CREATE OR REPLACE FUNCTION public.auto_confirm_demo_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.email_confirmed_at IS NULL THEN
    NEW.email_confirmed_at := NOW();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_auto_confirm_demo_users ON auth.users;

CREATE TRIGGER trg_auto_confirm_demo_users
BEFORE INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.auto_confirm_demo_users();
