# CASE ZERO — Launch Summary

**CASE ZERO** (*Think, Don't Just Ask*) is a mystery-based learning and skill development platform built to train critical thinking, scientific reasoning, and digital literacy through interactive 2D and 3D investigations.

---

## Architecture Overview

- **Frontend (`frontend/`):** React 18, Vite, Tailwind CSS, Framer Motion, Lucide React, Recharts, and lazy-loaded Three.js / React Three Fiber (`InvestigationScene.jsx`, `EvidenceBoard3D.jsx`, `HologramMentor3D.jsx`, `CameraRig.jsx`).
- **Backend (`backend/`):** Node.js + Express.js with Supabase JWT verification (`requireAuth`), admin role guards (`requireAdmin`), per-user rate limiting, strict CORS, and normalized error handling.
- **Database (`database/`):** Supabase PostgreSQL with Row Level Security (RLS) across all tables, keeping `case_rubrics` and `case_clue_links` strictly server-side (`service_role` only).

---

## 3D Investigation Room Workflow

1. **Enter Room:** Choose **2D Room** or lazy-loaded **3D Room** (category-themed: Museum Gallery, Science Lab, or Cyber Ops) with adaptive `High` / `Balanced` / `Low` graphics presets and WebGL context-loss recovery.
2. **Inspect & Annotate:** Click 3D props or wall cards to open the Zoom Inspection Drawer, jot pinpoint sticky notes, and toggle **Key Clue** (persisted in `evidence_annotations`).
3. **Map Clues:** Pair corroborating or contradicting evidence on the 2D/3D **Clue Board** (`clue_connections`) with live 3D curved relationship threads.
4. **Consult Holographic Mentor:** Press `M` or click the floating orb for voice-enabled Socratic coaching.

---

## OpenRouter Socratic Mentor Guardrails

- Task-aware model routing via `OPENROUTER_MENTOR_MODEL`, `OPENROUTER_DEBRIEF_MODEL`, and `OPENROUTER_FALLBACK_MODEL` (never hardcoded).
- Input sanitization & jailbreak detection (`sanitizeUserMessage`) + output leak filter (`validateMentorReply`).
- Progressive Hint Ladder (**Levels 0–3**) with automatic curated fallback hints (`Offline Guide Mode`) when OpenRouter is unavailable or rate-limited.

---

## 4-Dimension Rubric & 7 Practice Skill Indicators

- **Deterministic Evaluation (`scoringService.js`):** Evaluates verdicts across **30%** Conclusion Quality, **30%** Evidence Usage, **25%** Logical Reasoning, and **15%** Explanation Quality, paired with post-submission **Counterfactual Replay**, **Reasoning Graph Diff**, and **Hint Efficiency Insights**.
- **7 Practice Indicators (`skillService.js`):** Tracks rolling practice scores across *Critical Thinking, Logical Reasoning, Observation, Problem Solving, Decision Making, Scientific Thinking, and Digital Literacy* — explicitly framed as platform practice indicators, not clinical or psychometric assessments.
