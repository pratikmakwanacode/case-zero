# CASE ZERO — v1.0.0 3D Feature Freeze & Pre-Demo Sign-Off Checklist

## 1. Room Themes (`themeConfig.js`)
- [x] **`museum`** (*Logical Mystery*): Walnut wood desk, charcoal cork board, warm brass accents (`#d97706`), amber vitrine downlight, framed security window with rain shader.
- [x] **`science_lab`** (*Scientific Mystery*): Brushed steel benchtop, magnetic whiteboard surface, cyan-emerald instrument trim (`#06b6d4`), cool overhead fill.
- [x] **`cyber_ops`** (*Digital Literacy*): Matte obsidian hex-grid desk, dark glass evidence wall with telemetry traces, electric-blue rim lighting (`#38bdf8`).

## 2. Lighting Moods (`roomThemes.js`)
- [x] **`Noir Night`**: Cool moonlight window rim, tight warm amber desk lamp cone, moody slate shadows.
- [x] **`Gallery Dusk`**: Warm golden-hour rim light and balanced ambient fill (recommended for projectors / Director Mode).
- [x] **`Morning Brief`**: Bright neutral daylight through the window and crisp architectural legibility.

## 3. Navigation, Accessibility & Mobile (`390×844`)
- [x] Keyboard bindings verified: `1`–`4` (station views), `M` (mute/unmute), `U` (UV focus), `V` (2D/3D toggle), `P` (Director Mode), `Esc` (close drawer / exit Director Mode / return to overview).
- [x] Mobile touch ergonomics (`390×844`): `touch-action: none` scoped to `<Canvas>`, single-finger orbit & pinch-to-zoom, single-row horizontally scrollable toolbar, and `Balanced` default preset.
- [x] `RoomA11yBridge.jsx` ARIA live region announces camera transitions, prop inspection, and clue linking.

## 4. GPU Memory & Performance Guard
- [x] `PerformanceGuard.jsx` auto-steps DPR and disables heavy effects if FPS dips below `40` for `> 2s`.
- [x] `window.__CASEZERO_GPU_INFO__` and `?debug3d=1` (`SceneTelemetry.jsx`) confirm flat geometry/texture counts across sequential case switches (zero GPU resource leaks).

## 5. Visual QA & Master Gate
- [x] Visual QA Playwright smoke spec (`frontend/tests/e2e/roomVisualSmoke.spec.js`) captures `desktop-overview.png`, `desktop-desk.png`, and `mobile-overview.png` into `artifacts/visual-qa/`.
- [x] `npm run check:all` passes cleanly with exit code `0`.
