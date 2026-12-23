import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';

/**
 * Lightweight filmic post-processing strictly gated to the High graphics preset.
 * Selective Bloom (luminanceThreshold=1.05) keeps walls/papers crisp while
 * letting only the lamp filament, telemetry bar, and active highlights bloom.
 */
export default function PostFX({ enabled = false }) {
  if (!enabled) return null;

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        mipmapBlur
        luminanceThreshold={1.05}
        intensity={0.35}
      />
      <Vignette offset={0.28} darkness={0.45} />
    </EffectComposer>
  );
}
