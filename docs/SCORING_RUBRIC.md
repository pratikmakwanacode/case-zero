# CASE ZERO — Transparent Scoring Rubric & Skill Mapping

Verdict evaluation is implemented deterministically in [`backend/src/services/scoringService.js`](../backend/src/services/scoringService.js), and skill aggregation is handled by [`backend/src/services/skillService.js`](../backend/src/services/skillService.js).

---

## 1. Evaluation Dimensions & Weighting

At the product design level, CASE ZERO evaluates learner submissions across **4 core reasoning dimensions (100% total)**:

| Design Dimension | Target Weight | Implemented Rubric Criterion Mapping | What It Measures |
| --- | --- | --- | --- |
| **Conclusion Quality** | **30%** | `verdict_accuracy` | Whether the learner identifies the accurate root cause / conclusion (or an acceptable alternative). |
| **Evidence Usage** | **30%** | `evidence_synthesis` | Whether the learner cites key evidence signals and selects the supporting `key_evidence_ids`. |
| **Logical Reasoning** | **25%** | `logical_exclusion` / `verification_protocol` | Whether the learner rules out red herrings / competing hypotheses and applies sound verification logic. |
| **Explanation Quality** | **15%** | Combined coherence & signal completeness | Clarity and completeness of the written justification connecting evidence to the verdict. |

> **Implementation Note:** In [`database/seed-cases.sql`](../database/seed-cases.sql), each seeded case currently stores 3 weighted criteria (`40%` `verdict_accuracy`, `35%` `evidence_synthesis`, `25%` `logical_exclusion` or `verification_protocol`), summing to `100%`. `scoringService.js` normalizes dynamically over `totalWeight`, so updating a case's rubric rows in SQL to a 4-row `30 / 30 / 25 / 15` split requires zero code changes.

---

## 2. Deterministic Scoring Mechanics (`scoringService.js`)

For each rubric row:

1. **Signal Coverage:** Normalizes `verdict + explanation` to lowercase and checks how many `expected_signals` appear.
2. **Evidence Citation Blend:** When `private_answer_data.key_evidence_ids` is present, blends **75%** signal coverage with **25%** selected-evidence overlap, reporting any `missedEvidenceIds` in `feedback.improvements`.
3. **Weighted Total:** Computes `weightedSum / totalWeight` (0–100) and generates:
   - `feedback.summary` (tiered at `>= 80`, `>= 45`, `< 45`)
   - `feedback.strengths` (matched signals per criterion)
   - `feedback.improvements` (missed signals + missing key evidence count)
   - `feedback.canonical_conclusion` (revealed **only** after submission)
4. **Repeatability:** Pure function of inputs — identical submissions always yield identical scores.

---

## 3. Mapping to the 7 Practice Skill Indicators (`skillService.js`)

On every completed case (`POST /api/investigations/:id/submit`), `updateSkillsForCompletion()` maps rubric criteria and case category to the **7 target skill dimensions**:

1. **Critical Thinking**
2. **Logical Reasoning**
3. **Observation**
4. **Problem Solving**
5. **Decision Making**
6. **Scientific Thinking**
7. **Digital Literacy**

### Criterion → Skill Mapping

- `verdict_accuracy` → `Critical Thinking`, `Decision Making`, `Problem Solving`
- `evidence_synthesis` → `Observation`, `Critical Thinking`
- `logical_exclusion` → `Logical Reasoning`, `Problem Solving`
- `verification_protocol` → `Digital Literacy`, `Decision Making`

### Category → Domain Skill Mapping

- `Logical Mystery` → `Logical Reasoning`, `Observation`
- `Scientific Mystery` → `Scientific Thinking`, `Critical Thinking`
- `Digital Literacy` → `Digital Literacy`, `Decision Making`

### Rolling Average & Rank Progression

For each exercised skill, `skill_scores` updates using an incremental mean:

$$\text{new\_score} = \frac{(\text{prev\_score} \times \text{prev\_count}) + \text{sample\_avg}}{\text{prev\_count} + 1}$$

and increments `evidence_count` by `1`.

Investigator ranks in `profiles.investigator_rank` progress automatically based on completed cases and average evaluation score:

- **Junior Analyst:** Default starting rank
- **Field Investigator:** `>= 1` completed case and `>= 55` average score
- **Senior Analyst:** `>= 2` completed cases and `>= 75` average score
- **Lead Strategist:** `>= 3` completed cases and `>= 85` average score
