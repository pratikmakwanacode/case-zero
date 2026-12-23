# CASE ZERO — Blender `.glb` Asset Export Guide

The 3D Investigation Room ships with procedural fallback geometry so it boots instantaneously with zero external assets. To upgrade individual props with custom Blender models, drop `.glb` files into `frontend/public/models/` and update [`frontend/src/config/models3D.js`](../frontend/src/config/models3D.js).

---

## 1. Geometry & Poly Budgets

- **Per-prop triangle budget:** `< 15,000` triangles per prop (target `2,000–8,000` for hero props like the Investigation Desk or Display Case).
- **Scene total budget:** Keep the entire room under `50,000` triangles so integrated GPUs sustain 60 FPS.
- Apply **Shade Smooth** with **Auto Smooth / Weighted Normals** instead of high subdivision levels.

## 2. Scale, Axis & Pivot Conventions

- **Units:** `1 Blender unit = 1 meter` (`Y` up in glTF export — Blender handles `+Y` up automatically when **+Y Up** is checked).
- **Floor-resting props** (Desk, Display Case, Emitter Pedestal): Set origin/pivot at the **bottom center** `(x=0, y=0, z=0)` so props sit flush on `y = 0`.
- **Wall-mounted props** (Evidence Board): Set origin at the **center back** facing `+Z`.
- **Apply Transforms** (`Ctrl+A → All Transforms`) before exporting so `scale = 1` in Three.js.

## 3. Materials & Texture Limits

- **Texture size:** Keep total embedded textures **under `1 MB` per `.glb`** (`512×512` or `1024×1024` WebP/JPEG).
- Use **Principled BSDF** with packed ORM (Occlusion / Roughness / Metallic) maps; avoid procedural Blender shader nodes that do not bake to glTF.
- Match the CASE ZERO dark-dossier palette: obsidian/slate (`#0B0F17`, `#111827`), warm mahogany (`#2C1A12`), and brushed brass/amber accents (`#D97706`).

## 4. Export Settings (Blender → glTF 2.0 `.glb`)

1. Format: **glTF Binary (`.glb`)**
2. Include: **Selected Objects** (or Visible)
3. Transform: **+Y Up** enabled
4. Geometry: **Apply Modifiers** enabled, **Compression (Draco)** enabled (level 6)
5. Place exported files in `frontend/public/models/` and register them in `frontend/src/config/models3D.js`:

```js
export const MODELS_3D = {
  desk: '/models/investigation-desk.glb',
  displayCase: '/models/display-case.glb',
  lamp: null,
  evidenceBoard: null,
  hologramEmitter: null,
};
```

If a `.glb` file fails to load or returns `404`, `AssetModel.jsx` automatically falls back to the built-in procedural mesh without crashing.
