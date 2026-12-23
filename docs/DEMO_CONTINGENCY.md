# CASE ZERO — Demo-Day Contingency & Survival Guide

Use this 1-page checklist during live hackathon demos or presentations if network, projector, or hardware conditions degrade.

## Scenario A: OpenRouter returns `429` or times out
- **What happens automatically:** `mentorController.js` and `drillController.js` catch timeouts (`20s`) and `429`/`5xx` responses, serving curated progressive hints (`is_fallback: true`) and deterministic 60-second drills without crashing.
- **What to say to judges:** *"Notice the `Offline Guide Mode` badge — CASE ZERO automatically falls back to deterministic Socratic hints so learners never lose progress during API spikes."*

## Scenario B: Venue projector washes out dark 3D lighting
- **Quick fix:** Click the lighting mood button in the bottom-right `SceneToolbar` to cycle from **`Noir`** → **`Dusk`** → **`Bright`** *(Projector Safe)*.
- **Effect:** Immediately raises ambient and overhead fill lighting so evidence cards, connection threads, and desk props stay crisp on bright screens.

## Scenario C: Demo laptop GPU struggles or WebGL context drops
- **Quick fix:** Press **`V`** (or click **2D View** in the top bar / toolbar) to switch instantaneously to the **2D Evidence Room**.
- **Bonus:** Lowering the 3D quality preset to **`Balanced`** or **`Low`** in `SceneToolbar` immediately unmounts ambient dust particles and reduces shadow resolution while preserving full interactivity.

## Scenario D: Wi-Fi drops mid-demo
- **Quick fix:**
  1. Already-opened investigations remain readable from `localStorage` (`casezero_cache_<caseId>`), and note edits queue locally until connectivity returns.
  2. Use **Try Live Demo (No Login)** on the Landing Page (`/`) to demonstrate the full 3D Investigation Room, Clue Board, and Notebook Export locally without requiring live auth.

## Pre-Demo Verification Command
Run this from `backend/` before stepping on stage:
```bash
node scripts/backupCheck.js
```
