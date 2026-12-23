# CASE ZERO — REST API Reference

Base URL: `VITE_API_BASE_URL` (local: `http://localhost:5000`).  
All protected endpoints require `Authorization: Bearer <supabase_jwt>` (`401` on missing/invalid tokens).

---

## Health & Demo

| Method | Path | Auth | Description & Status Codes |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns `200` `{ status: "ok", service: "case-zero-api", db, timestamp }`. |
| `GET` | `/api/demo/case` | Public (30 req/min) | Returns `200` `{ case, evidence }` for *"The Missing Exhibition Artifact"* (zero private rubrics). `429` if rate-limited. |

---

## Cases

| Method | Path | Auth | Description & Status Codes |
| --- | --- | --- | --- |
| `GET` | `/api/cases` | Public | Lists `published` cases; optional `?category=` & `?difficulty=` filters (`200`). Never returns rubrics or clue links. |
| `GET` | `/api/cases/daily` | Public | Deterministically selects today's UTC Daily Mystery (`200` `{ date, case }`). |
| `GET` | `/api/cases/recommended` | `requireAuth` | Returns `200` `{ recommended_case, lowest_skill, suggested_difficulty, reason }`. |
| `GET` | `/api/cases/:caseId` | Public | Returns `200` `{ case }` (briefing & objective only). `404` on invalid/missing ID. |
| `GET` | `/api/cases/:caseId/evidence` | Public | Returns `200` `{ evidence }` ordered by `display_order`. `404` on invalid/missing ID. |

---

## Investigations, Annotations & Verdicts

All `/api/investigations/*` endpoints enforce `requireAuth` (`401`) and `investigation.user_id === req.user.id` (`403`).

| Method | Path | Body / Params | Response & Status Codes |
| --- | --- | --- | --- |
| `POST` | `/api/investigations` | `{ caseId }` | Creates or resumes an `active` investigation (`201` / `200`). `400` / `404` on invalid case. |
| `GET` | `/api/investigations/:id` | — | Returns `200` `{ investigation, note_text, clue_connections, mentor_interactions, submission, has_submission }`. `403` / `404`. |
| `PATCH` | `/api/investigations/:id/notes` | `{ note_text }` | Upserts investigation notes (`200`). `400` / `403` / `404`. |
| `POST` | `/api/investigations/:id/connections` | `{ evidence_a_id, evidence_b_id, user_label }` | Creates link (`201` `{ connection, signal: "interesting_link" \| "recorded" }`). `400` / `403` / `404`. |
| `DELETE` | `/api/investigations/:id/connections/:connectionId` | — | Deletes clue link (`200`). `403` / `404`. |
| `GET` | `/api/investigations/:id/annotations` | — | Lists pinpoint evidence annotations (`200` `{ annotations }`). |
| `PUT` | `/api/investigations/:id/annotations/:evidenceId` | `{ annotation_text, is_key_clue }` | Upserts evidence annotation (`200` `{ annotation }`). |
| `POST` | `/api/investigations/:id/events` | `{ event_type, payload }` | Records non-PII funnel event (`202` `{ recorded: true }`). `400` on invalid event type. |
| `POST` | `/api/investigations/:id/submit` | `{ verdict, explanation, selected_evidence_ids }` | Evaluates & locks verdict (`201` `{ submission, evaluation, hint_summary, skills_practiced, investigator_rank, newly_unlocked }`). **`409`** on duplicate submit. |
| `GET` | `/api/investigations/:id/evaluation` | — | Returns `200` `{ investigation, submission, evaluation, counterfactuals, reasoning_diff, replay_timeline }` (post-submission only). |

---

## AI Mentor

| Method | Path | Auth & Rate Limit | Request & Response |
| --- | --- | --- | --- |
| `POST` | `/api/mentor/message` | `requireAuth` + 15 req/min/user | Body: `{ investigationId, message, requestHint, activeEvidenceId? }`. Returns `200` `{ userMessage, mentorMessage, hintLevel, maxHintLevel, fallbackUsed, is_fallback, fallback_reason }`. `400` / `401` / `403` / `404` / **`429`**. |

---

## Analytics & Cohorts

| Method | Path | Auth | Response |
| --- | --- | --- | --- |
| `GET` | `/api/analytics/skills` | `requireAuth` | `200` `{ investigator_rank, cases_completed, average_score, skills, history, achievements }`. |
| `GET` | `/api/analytics/achievements` | `requireAuth` | `200` `{ achievements }`. |
| `GET` | `/api/analytics/funnel` | `requireAuth` | `200` `{ completed_cases, avg_evidence_viewed, avg_clue_connections, independent_solve_rate, hints_used_rate }`. |
| `GET` | `/api/cohorts` | `requireAuth` | Lists educator's cohorts (`200`). |
| `POST` | `/api/cohorts` | `requireAuth` | `{ name }` → `201` `{ cohort }` with `join_code`. |
| `POST` | `/api/cohorts/join` | `requireAuth` | `{ join_code }` → `200` `{ joined: true, cohort }`. |
| `GET` | `/api/cohorts/:id/analytics` | `requireAuth` (owner) | `200` `{ cohort, member_count, case_completion, dimension_averages, skill_averages, common_missed_evidence, students }`. `403` / `404`. |

---

## Admin Case Authoring Studio (`requireAuth` + `requireAdmin`)

| Method | Path | Request | Response & Status Codes |
| --- | --- | --- | --- |
| `POST` | `/api/admin/cases` | `{ title, category, difficulty, briefing, objective }` | Creates `draft` case (`201`). `401` / `403` (`ADMIN_REQUIRED`). |
| `POST` | `/api/admin/cases/generate` | `{ topic, category, difficulty }` | Generates & validates AI `draft` case via OpenRouter (`201`). `403` / `502` / `503`. |
| `POST` | `/api/admin/cases/:caseId/evidence` | `{ items }` | Saves ordered evidence items (`200`). |
| `PUT` | `/api/admin/cases/:caseId/rubric` | `{ criteria, expected_conclusion, acceptable_alternatives, progressive_hints }` | Saves private rubric & hints (`200`). |
| `POST` | `/api/admin/cases/:caseId/publish` | — | Validates ≥ 4 evidence items, 3 hints, 100% weights (`200` or `400`). |
