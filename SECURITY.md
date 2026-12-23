# Security Policy — CASE ZERO

## Secret Isolation
- `OPENROUTER_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are strictly server-side environment variables used only inside `backend/`.
- The frontend bundle (`frontend/`) uses only public Supabase client keys (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) and `VITE_API_BASE_URL`. Automated CI and bundle audits verify that no server-only secret identifiers appear in `frontend/dist/assets/`.

## Database & Row Level Security (RLS)
- Row Level Security is enabled on every Supabase PostgreSQL table.
- Authenticated users can only read and write their own `profiles`, `investigations`, `investigation_events`, `investigation_notes`, `clue_connections`, `mentor_interactions`, `evidence_annotations`, `submissions`, `evaluations`, `skill_scores`, `user_achievements`, and `case_bookmarks`.
- Direct `SELECT` access on `case_rubrics` and `case_clue_links` is explicitly blocked for `anon` and `authenticated` roles; hidden solutions, progressive hints, and canonical clue links are read exclusively by the backend service role and never exposed prior to verdict submission.

## AI Mentor Guardrails
- `backend/src/services/mentorGuardrails.js` sanitizes and caps user mentor messages (`600` chars), flags prompt-injection / spoiler-extraction attempts, and checks model replies against `forbidden_leak_terms` before returning responses to the client.
- Public endpoints (`GET /api/cases`, `GET /api/cases/:caseId`, `GET /api/demo/case`) never expose `case_rubrics`, `private_answer_data`, or `case_clue_links`.

## HTTP & Transport Hardening
- The Express API uses `helmet` with strict `X-Content-Type-Options`, HSTS in production, and `crossOriginResourcePolicy: { policy: 'cross-origin' }`, plus `cors` restricted to `FRONTEND_URL`.
- The Vercel frontend configuration (`frontend/vercel.json`) enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), geolocation=(), microphone=(self)` (keeping `microphone=(self)` enabled for the Voice-Activated AI Mentor).

## Responsible Vulnerability Disclosure
If you discover a security issue in CASE ZERO, please do not open a public issue with exploit details. Report it privately to the repository maintainers with reproduction steps, affected endpoints or files, and potential impact so we can address it promptly.
