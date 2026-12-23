-- Opt-in anonymous reasoning leaderboard support on profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS leaderboard_opt_in BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS public_alias TEXT;
