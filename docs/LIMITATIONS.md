# CASE ZERO — Honest Limitations & Future Roadmap

CASE ZERO is built as a focused, transparent learning MVP. This document outlines current boundaries and the planned upgrade path.

---

## Current MVP Limitations

1. **Practice Indicators, Not Formal Assessments:**
   - The 7 skill scores (*Critical Thinking, Logical Reasoning, Observation, Problem Solving, Decision Making, Scientific Thinking, Digital Literacy*) and investigator ranks are **platform practice indicators** derived from case evaluations. They are **not** validated psychometric or psychological assessments, nor formal credentials.
2. **Curated Fictional Case Catalog (3 Mysteries):**
   - The MVP ships with 3 seeded fictional cases (*The Missing Exhibition Artifact*, *The Disappearing Water*, *The Suspicious Email*). Authoring new cases currently requires inserting records via SQL rather than an in-app Case Studio.
3. **Card-Based 2D Clue Board:**
   - The Clue Board pairs Evidence A and Evidence B with a user-defined relationship label (`clue_connections`). It does not yet support freeform spatial drag-and-drop canvas coordinates or multi-hop visual graph layout.
4. **Single-Player Mode:**
   - Investigations, notes, mentor chats, and submissions are strictly scoped to a single authenticated user (`auth.uid()`). Collaborative team investigations are not supported in v1.
5. **Deterministic Signal-Based Grading:**
   - `scoringService.js` evaluates written verdicts deterministically against `expected_signals` and `key_evidence_ids`. While fast, predictable, and immune to LLM grading drift, nuanced paraphrasing that avoids expected keywords can score lower than an LLM-assisted rubric grader.
6. **Client-Side Evidence Flags:**
   - `viewed` and `relevant` evidence markers in `InvestigationRoom.jsx` persist in browser `localStorage` per investigation rather than a dedicated database column.

---

## Upgrade Path (Post-MVP Roadmap)

| Area | MVP State | Next-Version Upgrade |
| --- | --- | --- |
| **Grading Engine** | Deterministic signal & evidence-ID matching | Hybrid evaluator: deterministic evidence/link checks + structured LLM explanation rubric pass with confidence bounds |
| **Clue Board** | Paired card-based 2D relationship builder | Interactive node-edge canvas (pan/zoom, auto-layout, contradiction highlighting) |
| **Case Authoring** | SQL seed scripts | Admin Case Studio UI with rubric validator and hint previewer |
| **Learning Loop** | 3 starter cases, single-player | Multi-case tracks by domain, adaptive difficulty, and optional peer/cohort review |
| **Telemetry** | `localStorage` viewed/relevant flags | Server-persisted evidence inspection timestamps in `investigation_events` |
| **Frontend Bundle** | Single Vite bundle (>500 kB advisory) | Route-level `React.lazy()` code splitting for Analytics (Recharts) and Investigation Room |
