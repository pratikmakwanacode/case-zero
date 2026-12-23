# CASE ZERO — 3-Minute Live Demo Script

**Featured Case:** *The Missing Exhibition Artifact* (`Logical Mystery` • `Beginner`)  
**Before going on stage:** Run `database/reset-demo-user.sql` in Supabase so your demo account starts clean (`Junior Analyst`, `0` completed cases), and keep a second browser tab pre-signed in if venue Wi-Fi is slow.

---

## 0:00 – 0:25 | 1. Landing Page (*"Think, Don't Just Ask"*)

- **Action:** Show `/` (Landing Page).
- **Talk track:**
  > *"Most AI study tools act like answer vending machines — you paste a question and get a solution without doing the thinking. CASE ZERO flips that: **Think, Don't Just Ask.** Learners step into fictional mystery dossiers, inspect raw evidence, connect clues, and defend their own verdict."*
- **Click:** **Start Investigating** (or **Sign In**).

---

## 0:25 – 0:45 | 2. Sign In → Investigator Dashboard

- **Action:** Sign in on `/login` → land on `/dashboard`.
- **Talk track:**
  > *"Every investigator has a persistent profile, rank, and a 7-skill practice profile — right now we're starting fresh as a Junior Analyst with 0 completed cases."*
- **Click:** **Browse Case Library**.

---

## 0:45 – 1:05 | 3. Open "The Missing Exhibition Artifact"

- **Action:** On `/cases`, point out the **Featured Demo** badge on *The Missing Exhibition Artifact*.
- **Click:** **Start Investigation** → navigates to `/investigate/:caseId`.
- **Talk track:**
  > *"Let's open our featured case: the Meridian Brass Astrolabe vanished from Display Case B before opening night — no broken glass, no alarm."*

---

## 1:05 – 1:35 | 4. Inspect Evidence & Mark Relevant

- **Action:** Click **`EV-01` (Wing B Keycard Access Log)** → skim timestamps (`20:14` Marcus Hale, `20:19` Authorized Key) → click **Mark as Relevant** → close modal.
- **Action:** Click **`EV-04` (Conservation Lab Humidity Work Order)** → point out Work Order `#CW-884` (`68% RH` spike, relocation to Vault `B1-C`) → click **Mark as Relevant** → close modal.
- **Talk track:**
  > *"Notice how `EV-01` and `EV-04` automatically track as Viewed and Relevant. No forced entry — instead, we have an authorized key and an urgent humidity work order."*

---

## 1:35 – 2:00 | 5. Notes & 2D Clue Board

- **Action:** Switch to **Notes** tab → type: `Marcus Hale entered at 20:14 to move the astrolabe under Work Order CW-884 due to humidity.` (auto-saves).
- **Action:** Switch to **Clue Board** tab → select `EV-01` as Evidence A, `EV-04` as Evidence B, label `"Matches 20:14 access to Work Order CW-884"` → click **Connect Clues**.
- **Talk track:**
  > *"Learners document their hypothesis and explicitly link corroborating clues on the 2D Clue Board."*

---

## 2:00 – 2:25 | 6. OpenRouter AI Mentor (Socratic Hint)

- **Action:** In the right-hand **AI Mentor** panel, click **Request Hint (Level 1/3)** (or ask *"Just tell me who stole it"*).
- **Talk track:**
  > *"Even if you ask directly for the answer, our OpenRouter Socratic mentor refuses to spoil the solution. At Hint Level 1, it nudges your reasoning and ends with one focused question."*

---

## 2:25 – 2:45 | 7. Submit Final Verdict & Debrief

- **Action:** Click **Submit Final Verdict** → enter:
  - **Final Verdict:** `Not stolen — Conservator Marcus Hale relocated the astrolabe to Climate Vault B1-C under Work Order CW-884 due to a humidity spike.`
  - **Reasoning:** `At 20:14 Marcus Hale entered Wing B and used an authorized key at 20:19 with zero forced entry and no broken glass. White archival cotton gloves were left behind, the freight elevator went down to Basement B1, and a TEMP-CLIMATE crate moved along B1 while a printer outage and firmware maintenance left logs blank, ruling out Elena Vance and Priya Nair.`
  - Select `EV-01`, `EV-02`, `EV-03`, `EV-04`, `EV-05` → click **Submit Final Verdict**.
- **Talk track:**
  > *"Our deterministic scoring engine evaluates the verdict against hidden server-side rubrics — never exposed to the browser — and reveals the full breakdown and canonical resolution."*

---

## 2:45 – 3:00 | 8. Skill Analytics Radar Chart

- **Action:** Click **View Updated Skill Analytics** → `/analytics`.
- **Talk track:**
  > *"Immediately, the 7-skill Radar Chart, evidence sample counts, case history, and investigator rank update. All scores are honest practice indicators — built to train how you think, not just what you ask."*
- **Closing Tagline:** *"CASE ZERO: Think, don't just ask."*

---

## Backup Plan (If Venue Wi-Fi or Live AI Spikes)

- **If OpenRouter is slow or rate-limited:** The backend automatically falls back after 20s (or on error) to curated progressive hints from `case_rubrics.private_answer_data`, and `MentorChat` displays the calm **`Offline Guide Mode`** micro-badge so the demo never stalls.
- **If Supabase Auth is unreachable:** Keep a pre-authenticated tab open or show the local `CaseLibrary` preview mode while walking through the architecture in `README.md`.
