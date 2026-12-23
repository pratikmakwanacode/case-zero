# CASE ZERO — Hackathon & Recruiter Judge Q&A Cheat-Sheet

### 1. How do you stop users from jailbreaking the AI Mentor into revealing the culprit?
Every AI call passes through `backend/src/services/promptBoundary.js`, which strips control characters, neutralizes fake role markers (`system:`, `### SYSTEM`, `<|im_start|>`), and wraps user input inside `<untrusted_user_query>` delimiters beneath an immutable `AUTHORITY RULE:` system header. Afterward, `validateMentorReply(...)` in `mentorGuardrails.js` scans the model output against `forbidden_leak_terms` and replaces any leak with a safe Socratic redirect—verified by 10+ red-team attack cases in `backend/tests/promptInjection.test.js`.

### 2. What happens if OpenRouter goes down or rate-limits during a live demo?
`backend/src/services/circuitBreaker.js` implements a 3-state circuit breaker (`CLOSED` → `OPEN` → `HALF_OPEN`): after 3 consecutive OpenRouter failures (`timeout`, `429`, or `5xx`), the circuit opens for 60 seconds and immediately serves curated progressive hints (`is_fallback: true`) with zero wait time. After 60 seconds, it allows one probe request to self-heal back to `CLOSED` and logs the recovery event.

### 3. Why procedural PBR textures instead of downloaded GLTF models?
Generating walnut wood, plaster walls, charcoal cork, slate tiles, and Polaroid prints via `THREE.CanvasTexture` in `proceduralTextures.js` eliminates multi-megabyte network downloads and third-party CDN dependencies. The 3D room boots instantaneously, stays lazy-loaded in its own code-split chunk, and still supports optional `.glb` overrides via `AssetModel.jsx` when custom Blender assets are added.

### 4. How do you guarantee User A can't access User B's investigation?
Supabase Row Level Security (RLS) restricts every user-owned table to `auth.uid() = user_id` and blocks all direct `SELECT` access on `case_rubrics`, `case_clue_links`, and `security_audit_logs`. On the API layer, `targetSandbox.js` derives `userId` exclusively from the verified Supabase JWT (`req.user.id`), freezes `req.sandbox`, and returns `403 Forbidden` on any cross-user investigation or cross-case evidence ID.

### 5. How does your scoring stay fair and non-random?
`scoringService.js` runs a deterministic 4-dimension rubric (`30%` Conclusion Quality, `30%` Evidence Usage, `25%` Logical Reasoning, `15%` Explanation Quality) validated to sum to `100%` before a case can be published. Identical submissions always produce identical scores, and the AI debrief only enriches the narrative summary without altering rubric math.

### 6. How did you verify zero WebGL memory leaks across case switches?
Every custom `CanvasTexture`, `BufferGeometry`, `PointsMaterial`, and `ShaderMaterial` in `frontend/src/components/three/` disposes its GPU resources inside `useEffect` cleanup hooks (`disposeProceduralTextureSet`, `texture.dispose()`, `geometry.dispose()`). We also expose a dev-only `window.__CASEZERO_GPU_INFO__` helper and `SceneTelemetry.jsx` (`?debug3d=1`) to confirm geometry and texture counts stay flat across sequential case switches.

### 7. Does it work on mobile or low-end laptops?
Yes—mobile viewports (`< 768px`) default to the `Balanced` preset (skipping heavy `MeshReflectorMaterial` and `EffectComposer` bloom), scope `touchAction: 'none'` to `<Canvas>`, and use a single-row scrollable toolbar. On any device, `PerformanceGuard.jsx` monitors frame times and auto-tunes DPR/effects if FPS dips below 40, and pressing `V` switches instantaneously to the full-featured `2D Mode`.

### 8. What is the V2.0 roadmap?
CASE ZERO already includes foundational Admin Case Authoring (`AdminStudio.jsx`), Educator Cohort Analytics (`EducatorDashboard.jsx` with join codes), and lightweight offline dossier caching (`useOnlineStatus.js`). V2.0 expands into multiplayer team investigations, richer Blender `.glb` prop packs, and full Service Worker offline sync.

### 9. Why not use a vector database for every case?
Each mystery case is tightly bounded (5–9 evidence items) and strictly isolated inside a single `req.sandbox` target. Passing the exact scoped evidence directly in the locked prompt guarantees 100% deterministic grounding with zero cross-case retrieval bleed or vector-store latency.

### 10. How can someone run this locally in under 2 minutes?
Clone the repo, set `MOCK_AI=true` in `backend/.env` (for zero-cost local AI simulation without needing an OpenRouter key), and run `npm run dev` in `backend/` and `frontend/`—or launch the hardened containers directly with `docker compose up --build`.
