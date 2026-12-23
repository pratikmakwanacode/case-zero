# CASE ZERO

**Think, Don't Just Ask.**

CASE ZERO is a mystery-based learning and skill development platform where learners inspect structured evidence, map causal clue connections, ask an OpenRouter-powered Socratic mentor for progressive hints, submit evidence-backed verdicts, and track rolling practice indicators across 7 reasoning skills.

> **Transparency Note:** All dossiers are fictional learning scenarios created for skill practice. Investigator ranks and skill scores are platform practice indicators — not validated psychological assessments or formal certifications.

---

## Monorepo Structure

```text
case-zero/
├── frontend/          React + Vite + Tailwind CSS + Framer Motion + Lucide + Recharts
│   └── vercel.json    SPA rewrite config for Vercel
├── backend/           Node.js + Express.js + OpenAI/OpenRouter SDK + Supabase Admin
├── database/
│   ├── schema.sql     13 PostgreSQL tables + strict RLS policies
│   └── seed-cases.sql 3 idempotent mystery dossiers with rubrics & progressive hints
├── docs/              Architecture notes
└── .env.example       Combined reference of environment variables
```

---

## Local Setup

### 1. Database (Supabase PostgreSQL)

1. Create a new Supabase project.
2. Open the **SQL Editor** and execute [`database/schema.sql`](database/schema.sql).
3. Then execute [`database/seed-cases.sql`](database/seed-cases.sql).
4. In **Authentication → URL Configuration**, add `http://localhost:5173` to **Redirect URLs** and set your **Site URL**.

### 2. Backend (`backend/`)

```bash
cd backend
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENROUTER_API_KEY, OPENROUTER_MODEL
npm install
npm run dev
```

Verify health: `GET http://localhost:5000/api/health` → `{ "status": "ok", "service": "case-zero-api", ... }`.

### 3. Frontend (`frontend/`)

```bash
cd frontend
cp .env.example .env
# Fill in VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_BASE_URL=http://localhost:5000
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## Environment Variables

### Frontend (`frontend/.env` — public, browser-safe ONLY)

| Variable | Example | Description |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | `https://<project>.supabase.co` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | `<anon-key>` | Public Supabase anonymous key (RLS enforced) |
| `VITE_API_BASE_URL` | `http://localhost:5000` | Deployed CASE ZERO backend base URL |

### Backend (`backend/.env` — server-side secrets ONLY)

| Variable | Example | Description |
| --- | --- | --- |
| `PORT` | `5000` | Express server port |
| `NODE_ENV` | `production` | Hides stack traces in error responses when `production` |
| `FRONTEND_URL` | `https://your-app.vercel.app` | Comma-separated allowed CORS origin(s) |
| `SUPABASE_URL` | `https://<project>.supabase.co` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | `<service-role-key>` | Privileged key (never expose to frontend) |
| `OPENROUTER_API_KEY` | `<openrouter-key>` | OpenRouter API key (never expose to frontend) |
| `OPENROUTER_MODEL` | `openai/gpt-4o-mini` | Model ID read exclusively from env |
| `OPENROUTER_BASE_URL` | `https://openrouter.ai/api/v1` | OpenRouter OpenAI-compatible base URL |

---

## Security & API Guarantees

- **Secret Isolation:** `OPENROUTER_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` live exclusively in `backend/` and never appear in `frontend/` or built assets.
- **Hidden Solutions & Hints:** `case_rubrics` and `case_clue_links` have RLS enabled with explicit `REVOKE ALL ... FROM anon, authenticated` and deny-all policies. Public endpoints (`/api/cases`, `/api/cases/:caseId`, `/api/cases/:caseId/evidence`) never select or return rubric data.
- **Strict CORS:** Restricted to `process.env.FRONTEND_URL` with credentials support.
- **Auth & Status Codes:** Protected routes verify Supabase JWTs (`401`), enforce investigation ownership (`403`), reject malformed/missing IDs (`404` / `400`), and block duplicate verdict submissions (`409 Conflict`).
- **Rate Limiting:** `POST /api/mentor/message` is rate-limited to 15 requests/minute per authenticated user.
- **Graceful Fallback:** If OpenRouter fails, times out (20s), or is unconfigured, the mentor falls back to curated progressive hints from `case_rubrics.private_answer_data`.

---

## Deployment Checklist (Vercel + Render)

### Backend on Render

1. Create a new **Web Service** pointing to the repository.
2. Set **Root Directory** to `backend`.
3. Set **Build Command** to `npm install`.
4. Set **Start Command** to `npm start`.
5. Set **Health Check Path** to `/api/health`.
6. Configure all backend environment variables (`NODE_ENV=production`, `FRONTEND_URL=https://<your-vercel-domain>`, Supabase, and OpenRouter keys).
7. Deploy and confirm `GET https://<your-render-url>/api/health` returns `200 OK`.

### Frontend on Vercel

1. Import the repository into Vercel.
2. Set **Root Directory** to `frontend`.
3. Framework preset: **Vite** (`npm run build`, output `dist`).
4. `frontend/vercel.json` is already configured with the SPA rewrite rule (`"/(.*)" -> "/index.html"`).
5. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_BASE_URL=https://<your-render-url>`.
6. Deploy and copy your final Vercel production URL.

### Post-Deploy Auth & CORS Wiring

1. Update Render's `FRONTEND_URL` to match your exact Vercel URL (no trailing slash).
2. In Supabase **Authentication → URL Configuration**:
   - Set **Site URL** to `https://<your-vercel-domain>`.
   - Add `https://<your-vercel-domain>/**` to **Redirect URLs**.
3. Run the end-to-end smoke test: **Sign In → Case Library → Investigation Room → Evidence Inspector → Clue Board → AI Mentor Hint → Submit Verdict → Skill Analytics Radar Chart**.

---

## Known MVP Limitations

- **Verdict evaluation scoring:** Uses deterministic keyword/signal matching against rubric `expected_signals` rather than an LLM grading pass.
- **Viewed / Relevant evidence flags:** Stored per investigation in browser `localStorage` rather than a dedicated database table.
- **Bundle size:** Frontend bundle exceeds Vite's 500 kB advisory due to Recharts and Framer Motion; route-level code splitting can be added post-MVP.
- **Seeded content:** Includes 3 fictional starter mysteries; authoring new cases is currently performed via SQL seed scripts.
# case-zero
