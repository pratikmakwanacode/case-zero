# CASE ZERO — Hackathon Judge One-Pager

> *"Traditional AI gives answers. CASE ZERO builds an environment where people practice finding answers."*

---

## Core Architecture

```text
React + Vite + Tailwind + Three.js / R3F (Lazy-Loaded 3D Room)
        │
        ▼  Supabase JWT + Strict CORS
Node.js + Express REST API (Rate Limiting, Error Normalization, Guardrails)
        ├──► OpenRouter AI Mentor (Task-Aware Model Routing + Offline Fallback)
        ├──► Deterministic Rubric Engine (30 / 30 / 25 / 15 Evaluation)
        └──► Supabase PostgreSQL (RLS; Private Rubrics & Clue Links Hidden)
```

---

## Key Differentiators

1. **Interactive 3D Investigation Simulator (With Instant 2D Fallback):**
   - Category-themed 3D rooms (*Museum Gallery*, *Science Lab*, *Cyber Ops*), clickable 3D Evidence Board with curved relationship threads, pinpoint annotations, voice-enabled Holographic AI Mentor, and `Noir Night` / `Gallery Dusk` / `Forensic Bright` projector lighting modes.
   - Code-split via `React.lazy()` so the 2D app loads fast and recovers automatically on WebGL context loss.
2. **Anti-Spoiler Socratic AI Guardrails:**
   - Progressive Hint Ladder (**Levels 0–3**), prompt-injection detection (`sanitizeUserMessage`), output leak filtering (`validateMentorReply`), and automatic curated fallback hints (`Offline Guide Mode`).
3. **Transparent 4-Dimension Rubric & 7 Practice Indicators:**
   - Deterministic scoring across **30%** Conclusion Quality, **30%** Evidence Usage, **25%** Logical Reasoning, and **15%** Explanation Quality — plus post-submission **Counterfactual Replay**, **Reasoning Graph Diff**, **Hint Efficiency Insights**, and **Investigation Replay Timeline**.
   - Tracks rolling practice indicators across 7 core skills (*Critical Thinking, Logical Reasoning, Observation, Problem Solving, Decision Making, Scientific Thinking, Digital Literacy*) without making clinical or psychometric claims.

---

## Live Demo Shortcut (Zero Login Required)

1. Open the **Landing Page** (`/`) and click **"Try Live Demo (No Login)"** → opens `/demo` directly in the **3D Investigation Room** for **"The Missing Exhibition Artifact"**.
2. Click `3` (**Evidence Board**) or `4` (**Display Case**) to inspect artifacts, link clues, and press `M` to test the **Holographic AI Mentor**.
3. Click **Preview 4-Dimension Evaluation** to see the transparent rubric breakdown.
