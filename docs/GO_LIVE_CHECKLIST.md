# CASE ZERO — Final Go-Live Sign-Off Checklist

## 1. Database Gate
- [ ] All SQL schema & migrations (`database/schema.sql` and `002`–`010`) applied in Supabase.
- [ ] Seed integrity verified (`cd backend && npm run check:seeds`).
- [ ] Row Level Security (RLS) confirmed active on all tables, with `case_rubrics`, `case_clue_links`, and `security_audit_logs` restricted to `service_role`.

## 2. Security Gate
- [ ] Zero-Trust check passed (`npm run check:security`).
- [ ] `OPENROUTER_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` exist exclusively in backend environment variables.
- [ ] `MOCK_AI=false` in production backend `.env`.
- [ ] `frontend/vercel.json` security headers (`CSP`, `X-Frame-Options`, `nosniff`, `Permissions-Policy`) active.

## 3. Verification Gate
- [ ] Full verification suite passed (`npm run check:all` exits `0`).
- [ ] **Try Live Demo (No Login)** flow verified on desktop (`1440×900`) and mobile (`390×844`).
- [ ] Backup readiness verified (`cd backend && node scripts/backupCheck.js`).

## 4. Launch Gate
- [ ] `CHANGELOG.md` updated (`npm run changelog`).
- [ ] Release tag verified (`npm run release:check`).
- [ ] Live backend verified (`TARGET_URL=<api-url> npm run verify:deploy` in `backend/`).
