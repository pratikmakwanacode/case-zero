# CASE ZERO — AI Mentor Guardrails & Fallback Rules

The **CASE ZERO Investigation Mentor** is implemented in [`backend/src/services/openRouterService.js`](../backend/src/services/openRouterService.js), [`backend/src/controllers/mentorController.js`](../backend/src/controllers/mentorController.js), and [`backend/src/routes/mentorRoutes.js`](../backend/src/routes/mentorRoutes.js).

---

## 1. OpenRouter Request Flow

1. **Authentication & Rate Limiting:**
   - `POST /api/mentor/message` requires a valid Supabase JWT via `requireAuth` (`401` otherwise).
   - Protected by `express-rate-limit` at **15 requests per minute per authenticated user** (`keyGenerator: req.user?.id ?? req.ip`).
2. **Ownership & Input Validation:**
   - Validates `investigationId` UUID (`400`), checks non-empty `message` or `requestHint: true` (`400`), and enforces a `1000`-character message cap (`400`).
   - Verifies `investigation.user_id === req.user.id` (`403` otherwise).
3. **Context Assembly (Server-Side Only):**
   - Loads case briefing/objective, ordered visible evidence, learner's saved notes, prior `mentor_interactions` (last 8 turns), and private `case_rubrics.private_answer_data` (never sent directly to the client).
4. **Model Configuration (`openRouterService.js`):**
   - Uses the official `openai` SDK pointed at `process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1'` with `process.env.OPENROUTER_API_KEY`.
   - Reads the model **exclusively** from `process.env.OPENROUTER_MODEL` (never hardcoded).
   - Enforces a **20-second request timeout**, `temperature: 0.4`, and `max_tokens: 350`.
5. **Persistence:**
   - Both the learner's message and the mentor's reply are persisted in `mentor_interactions` with `model` and `hint_level`.

---

## 2. Progressive Hint Ladder (Levels 0–3)

The backend tracks `hint_level` across `mentor_interactions`. When `requestHint: true` is sent, `hint_level` increments by `1` (capped at `3`):

| Level | Mode | Mentor Directive |
| --- | --- | --- |
| **Level 0** | Socratic Coaching | Guide the learner's own reasoning without giving away hints prematurely. |
| **Level 1** | Broad Direction | Offer a gentle, broad directional nudge without naming a specific solution. |
| **Level 2** | Evidence Pointer | Point the learner toward one relevant evidence item code (e.g., `EV-02`) to inspect closely. |
| **Level 3** | Relationship Nudge | Highlight how two specific evidence items connect or contradict each other, without stating the final verdict. |

---

## 3. Anti-Spoiler & Anti-Hallucination Constraints

Every OpenRouter call prepends a strict system prompt enforcing:

- **No Premature Answers:** NEVER reveal the canonical solution, culprit, or final verdict before submission.
- **Zero Fabrication:** NEVER invent facts, suspects, timestamps, or evidence outside the provided case record.
- **Conciseness:** Keep replies to 2–4 sentences maximum.
- **Socratic Closure:** End with **exactly one** useful Socratic question pushing the learner's reasoning forward.
- **Direct-Ask Refusal:** If the learner asks for the answer outright, politely decline and respond with a focused guiding question.

---

## 4. Reliability Fallback Behavior

If `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` are unconfigured, or if OpenRouter times out (20s), hits upstream rate limits (`429`), errors (`5xx`), or returns empty content:

1. `mentorController.js` catches the error and logs a structured `openrouter_fallback_triggered` warning.
2. It reads the curated `progressive_hints` array from `case_rubrics.private_answer_data` matching the current `hint_level` (clamped `1–3`).
3. If a case has no curated hints, it returns a safe, generic Socratic coaching prompt for that level.
4. The reply is saved and returned normally with `model: "fallback-rubric-hint"` and `fallbackUsed: true`, ensuring the investigation remains 100% playable without crashing the UI.
