/**
 * Centralized optional Blender (.glb / .gltf) asset registry for CASE ZERO.
 * Set any entry to '/models/<filename>.glb' after placing exported assets in
 * `frontend/public/models/`. When null, the 3D scene renders procedural fallbacks.
 */
export const MODELS_3D = {
  desk: null,
  displayCase: null,
  lamp: null,
  evidenceBoard: null,
  hologramEmitter: null,
};
