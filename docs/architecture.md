# CASE ZERO — Architecture Overview

## Monorepo Layout

```text
case-zero/
├── frontend/     React + Vite + Tailwind CSS + Framer Motion + Lucide + Recharts
├── backend/      Node.js + Express.js API + OpenRouter + Supabase Admin
├── database/     PostgreSQL schema and seed scripts for Supabase
├── docs/         Architecture and onboarding documentation
└── .env.example  Combined reference of environment variable names
```

## Secret Isolation Rules

- **`frontend/.env`** contains ONLY browser-safe `VITE_*` variables:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `VITE_API_BASE_URL`
- **`backend/.env`** holds all privileged credentials:
  - `SUPABASE_SERVICE_ROLE_KEY`
  - `OPENROUTER_API_KEY`
- Never reference `OPENROUTER_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` inside `frontend/`.

## Local Development

1. Copy `backend/.env.example` to `backend/.env` and fill in values.
2. Copy `frontend/.env.example` to `frontend/.env` and fill in values.
3. Start the backend:
   ```bash
   cd backend && npm run dev
   ```
4. Start the frontend:
   ```bash
   cd frontend && npm run dev
   ```
5. Verify API health: `GET http://localhost:5000/api/health`.
