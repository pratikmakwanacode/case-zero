# CASE ZERO — 8-Slide Hackathon Pitch Outline

1. **Title & Hook — *CASE ZERO: Think, Don't Just Ask***
   - A 3D mystery-based learning platform that trains critical thinking, scientific reasoning, and digital literacy.
2. **The Problem — Answer Dependency**
   - Traditional AI chat tools act like answer vending machines: learners paste a prompt, copy a response, and skip the reasoning process.
3. **The Solution — 3D Mystery-Based Investigation Simulator**
   - Learners step into interactive, category-themed 3D investigation rooms (Museum Gallery, Science Lab, Cyber Ops) where they inspect raw evidence, link clues on a 3D board, and defend their own verdict.
4. **Live Demo Flow — *The Missing Exhibition Artifact***
   - Zero-login sandbox (`/demo`) → inspect 3D Display Case & Evidence Board → link `EV-01` + `EV-04` → ask the Holographic AI Mentor → submit verdict → watch the 7-skill Radar Chart update.
5. **AI Mentor Architecture — Socratic Guardrails & Fallbacks**
   - Powered by OpenRouter task-aware model routing (`OPENROUTER_MENTOR_MODEL` / `OPENROUTER_DEBRIEF_MODEL` / `OPENROUTER_FALLBACK_MODEL`), prompt-injection detection, output anti-spoiler filtering, and automatic curated offline fallback hints.
6. **Transparent Scoring Rubric**
   - Deterministic, repeatable evaluation across 4 dimensions: **30%** Conclusion Quality, **30%** Evidence Usage, **25%** Logical Reasoning, **15%** Explanation Quality — hidden server-side via Supabase RLS.
7. **Skill Analytics & Real Impact**
   - Rolling practice indicators across 7 core skills, investigation habit telemetry, and learning-focused badges — honestly framed as practice indicators rather than clinical tests.
8. **Scalability Roadmap**
   - **V2:** Admin Case Authoring Studio (live today) & Educator Cohort Analytics.
   - **V3:** Multiplayer team investigations, custom Blender `.glb` asset packs, and hybrid LLM + deterministic rubric grading.
