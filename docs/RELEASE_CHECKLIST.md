# CASE ZERO — Final Release & Pre-Demo Checklist

Use this checklist before pushing to GitHub, deploying to **Vercel** (frontend) and **Render** (backend), or stepping on stage for a live demo.

---

## 1. Build & Automated Test Verification

Run from the repository root:

```powershell
# Backend unit & API security tests (scoringService + auth/CORS/404/409/403 guards)
cd backend
npm test

# Frontend production bundle (Vite + Tailwind + Lazy 3D InvestigationScene)
cd ../frontend
npm run build
```

Both commands must exit with code `0` and zero missing-import errors.

---

## 2. Secret-Leak Check (`frontend/dist/`)

Verify that server-only secrets never appear anywhere in `frontend/` or the compiled `frontend/dist/` bundle:

```powershell
# PowerShell
Get-ChildItem -Path 'frontend' -Recurse -File |
  Where-Object { $_.FullName -notmatch '\\node_modules\\' } |
  Select-String -Pattern 'OPENROUTER_API_KEY|SUPABASE_SERVICE_ROLE_KEY'
```

```bash
# macOS / Linux
grep -rnE "OPENROUTER_API_KEY|SUPABASE_SERVICE_ROLE_KEY" frontend/src frontend/dist
```

Expected output: **0 matches**.

---

## 3. Render Backend Environment Checklist

Configure these variables in **Render → Web Service → Environment**:

- [ ] `NODE_ENV=production`
- [ ] `PORT=5000` (or Render-assigned port)
- [ ] `FRONTEND_URL=https://<your-vercel-domain>` *(no trailing slash)*
- [ ] `SUPABASE_URL=https://<your-project-id>.supabase.co`
- [ ] `SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>`
- [ ] `OPENROUTER_API_KEY=<your-openrouter-api-key>`
- [ ] `OPENROUTER_MODEL=<fast-default-model>`
- [ ] `OPENROUTER_MENTOR_MODEL=<fast-socratic-mentor-model>`
- [ ] `OPENROUTER_DEBRIEF_MODEL=<strong-debrief-model>`
- [ ] `OPENROUTER_FALLBACK_MODEL=<backup-model-for-429-or-5xx>`
- [ ] `OPENROUTER_BASE_URL=https://openrouter.ai/api/v1`

Verify health after Render deploy: `GET https://<your-render-domain>/api/health` → `200 OK` (`{ "status": "ok", "service": "case-zero-api" }`).

---

## 4. Vercel Frontend & Supabase Auth Redirect Checklist

In **Vercel → Project Settings → Environment Variables**:

- [ ] `VITE_SUPABASE_URL=https://<your-project-id>.supabase.co`
- [ ] `VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>`
- [ ] `VITE_API_BASE_URL=https://<your-render-domain>`
- [ ] Confirm `frontend/vercel.json` is present (`"/(.*)" -> "/index.html"` SPA rewrite).

In **Supabase → Authentication → URL Configuration**:

- [ ] **Site URL:** `https://<your-vercel-domain>`
- [ ] **Redirect URLs:** Add `https://<your-vercel-domain>/**` and `http://localhost:5173/**`

---

## 5. Pre-Demo Database Reset

If resetting your demo presenter account right before presenting:

1. Open Supabase **SQL Editor**.
2. Paste [`database/reset-demo-user.sql`](../database/reset-demo-user.sql), set `v_demo_user_id` to your demo user's UUID, and execute.

---

## 6. 8-Step Live Smoke Test Path

1. **Sign In → Dashboard:** Sign in on `/login`; verify `/dashboard` loads rank, metrics, and **Recommended Next Case**.
2. **Select Featured Case:** Open `/cases` and click **Start Investigation** on **"The Missing Exhibition Artifact"** (`Featured Demo`).
3. **Enter 3D Investigation Room:** Toggle **3D Room**; verify procedural fallback renders smoothly and test **High / Balanced / Low** quality presets in the bottom toolbar.
4. **Inspect Evidence Object:** Click an evidence pin or the **Display Case** (`4`) → verify smooth camera zoom, open inspector, and toggle **Mark as Relevant**.
5. **Connect Clues on 3D Evidence Board:** Press `2` (**Desk**) / `3` (**Evidence Board**), open **Manage Connections**, link two clues, and verify the curved 3D relationship line appears immediately.
6. **Holographic AI Mentor:** Press `M` (or click the floating orb) → request a Hint → confirm a Socratic question is returned (or `"Offline Guide Mode"` activates cleanly if offline).
7. **Submit Final Verdict:** Click **Submit Final Verdict**, submit reasoning, and verify the transparent score breakdown and canonical resolution appear (and duplicate submit returns `409`).
8. **Analytics Update:** Click **View Updated Skill Analytics** → confirm the 7-skill Radar Chart, sample counts, and Case History table update immediately.

---

## 7. Automated GitHub Push Checklist

```bash
git status
# Confirm NO .env files, node_modules/, or frontend/dist/ are staged
git add -A
git commit -m "chore: finalize CASE ZERO v1 release (3D room, PWA cache, a11y, tests, docs)"
git push origin main
```
