# CASE ZERO

**Think, don't just ask.**

Built by **Team codeX** for **The CodeSolstice — NSUT Delhi**.

CASE ZERO is a mystery-based learning and skill development platform where learners inspect structured evidence in an interactive 3D investigation room (with instant 2D fallback), map causal clue connections, interrogate witnesses, consult a zero-spoiler Socratic AI mentor, submit evidence-backed verdicts, and track rolling practice indicators across 7 reasoning skills.

> **Transparency Note:** All dossiers are fictional learning scenarios created for skill practice. Investigator ranks and skill scores are platform practice indicators — not validated psychological assessments or formal certifications.

---

## Submission Links

- **GitHub Repository:** [https://github.com/pratikmakwanacode/case-zero](https://github.com/pratikmakwanacode/case-zero)
- **Live Demo:** `https://<your-vercel-domain>.vercel.app` *(update with final deployed URL before submission)*
- **Instant Sandbox Mode:** `/demo` *(playable 3D Investigation Room with zero login required)*

---

## Screenshots

### 1. Landing Hero & Live 3D Desk Preview
![CASE ZERO Landing Hero and 3D Desk Preview](./docs/screenshots/hero.jpg)

### 2. 3-Step Investigation Flow & Transparency Note
![CASE ZERO 3-Step Investigation Workflow](./docs/screenshots/workflow.jpg)

### 3. Investigator Dashboard
![CASE ZERO Investigator Dashboard](./docs/screenshots/dashboard.jpg)

### 4. Interactive 3D Room, Witness Terminal & Socratic AI Mentor
![CASE ZERO 3D Investigation Room with Witness Terminal and AI Mentor](./docs/screenshots/room-3d.jpg)

### 5. Evidence Dossier Cards & AI Mentor Panel (2D Fallback Mode)
![CASE ZERO Evidence Dossier Cards and AI Mentor Panel](./docs/screenshots/evidence-cards.jpg)

---

## Core Features

- **Interactive 3D Investigation Room (with 2D Fallback Mode):** Procedural PBR textures, dynamic room themes (`museum`, `science_lab`, `cyber_ops`), 360° prop inspection (`ExamineRig`), 3D Evidence Board with animated catenary yarn links, live `CaseMonitor3D` telemetry, and instant **2D Mode** toggle for low-end devices or WebGL fallback.
- **Socratic Zero-Spoiler AI Mentor & Witness Terminal:** Powered by OpenRouter with strict `promptBoundary.js` input/system isolation (`<untrusted_user_query>`), progressive Hint Ladder (Levels 0–3), anti-spoiler output filtering, and an interactive **3D Voice Witness Terminal** (`/api/interrogate`) with alibi tension detection.
- **3-State AI Circuit Breaker:** Automatic `CLOSED → OPEN → HALF_OPEN` gateway resilience (`circuitBreaker.js`) serving deterministic local fallback hints whenever upstream AI providers time out or rate-limit.
- **Deterministic 100% 4-Dimension Rubric:** Transparent evaluation engine weighted across Conclusion Quality (`30%`), Evidence Usage (`30%`), Logical Reasoning (`25%`), and Explanation Quality (`15%`) — repeatable across runs.
- **SHA-256 Tamper-Evident Audit Chain:** Hash-chained security event logging (`securityAuditLog.js`) verifiable via `/api/admin/audit-verify`.
- **Educator & Admin Tooling:** Cohort Analytics dashboard, AI-assisted **Case Generator from PDF/Report** (`status: 'draft'`, 100% rubric validation), and real-time AI cost/latency telemetry badge.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | `React 18`, `Vite`, `Tailwind CSS`, `Three.js / React Three Fiber (@react-three/fiber, @react-three/drei)`, `Framer Motion`, `Lucide React`, `Recharts` |
| **Backend** | `Node.js`, `Express.js`, `Helmet`, `express-rate-limit`, `OpenAI / OpenRouter SDK` |
| **Database & Auth** | `Supabase` (`PostgreSQL`, Row-Level Security `RLS`, Auth JWT, Realtime Co-Op Broadcast) |
| **AI Gateway** | `OpenRouter` (Task-aware mentor/debrief routing + `MOCK_AI=true` local mode) |

---

## Quick-Start Setup

### 1. Database (`database/` & `supabase/migrations/`)

1. Create a Supabase project.
2. Open the **SQL Editor** and run [`database/schema.sql`](database/schema.sql) followed by [`database/seed-cases.sql`](database/seed-cases.sql).
3. *(Optional for Hackathon Demo)* Run [`supabase/migrations/auto_confirm_demo.sql`](supabase/migrations/auto_confirm_demo.sql) to auto-confirm demo signups, or run `npm run seed:demo` after configuring `backend/.env`.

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

## Security & Verification

Run the full zero-trust, hygiene, unit/security test, and production bundle audit suite from the repo root:

```bash
npm run check:security
npm run check:all
```

- **Secret Isolation:** `OPENROUTER_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` exist exclusively in `backend/` and never appear in `frontend/` or `dist/assets/`.
- **Hidden Solutions:** `case_rubrics` and `case_clue_links` are locked behind PostgreSQL RLS and never returned by public endpoints before verdict submission.
- **Strict CORS & Rate Limiting:** Restricted to `process.env.FRONTEND_URL` with per-user rate limits on mentor and interrogation endpoints.

---

## Deployment Checklist (Vercel + Render)

### Backend on Render

1. Create a **Web Service** with **Root Directory** `backend`, **Build Command** `npm install`, **Start Command** `npm start`, and **Health Check Path** `/api/health`.
2. Set `NODE_ENV=production`, `FRONTEND_URL=https://<your-vercel-domain>`, Supabase, and OpenRouter environment variables.

### Frontend on Vercel

1. Import the repo with **Root Directory** `frontend` and **Framework Preset** `Vite` (`npm run build` → `dist`).
2. [`frontend/vercel.json`](frontend/vercel.json) enforces SPA rewrites and strict security headers (`CSP`, `X-Frame-Options`, `nosniff`, `Permissions-Policy`).
3. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_BASE_URL=https://<your-render-url>`.
