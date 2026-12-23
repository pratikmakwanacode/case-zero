import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const RAIN_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RAIN_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform vec3 uTint;
  uniform float uRainStrength;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 grid = vec2(26.0, 6.0);
    vec2 uv = vUv * grid;
    float col = floor(uv.x);
    float speed = 1.4 + hash(vec2(col, 1.0)) * 1.3;
    uv.y += uTime * speed + hash(vec2(col, 7.0)) * 6.0;

    vec2 cell = fract(uv);
    float streak = smoothstep(0.45, 0.5, cell.x) * (1.0 - smoothstep(0.5, 0.55, cell.x));
    float dropFade = smoothstep(0.0, 0.25, cell.y) * (1.0 - smoothstep(0.35, 0.95, cell.y));
    float dropMask = step(0.55, hash(vec2(col, floor(uv.y))));

    float rain = streak * dropFade * dropMask * uRainStrength;
    vec3 color = uTint + vec3(0.45, 0.65, 0.9) * rain * 0.65;
    float alpha = 0.55 + rain * 0.35;
    gl_FragColor = vec4(color, alpha);
  }
`;

const BOKEH_LIGHTS = [
  { pos: [-0.42, 0.28, -0.05], radius: 0.09, color: '#F59E0B', opacity: 0.22 },
  { pos: [0.35, 0.12, -0.05], radius: 0.11, color: '#38BDF8', opacity: 0.18 },
  { pos: [-0.15, -0.25, -0.05], radius: 0.07, color: '#FDE68A', opacity: 0.2 },
  { pos: [0.48, -0.32, -0.05], radius: 0.08, color: '#60A5FA', opacity: 0.16 },
];

export default function WindowAtmosphere({
  lightingMood = 'noir',
  quality = 'balanced',
}) {
  const materialRef = useRef(null);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const animateRain = quality !== 'low' && !reducedMotion;

  const { tintColor, rimColor, rimIntensity, rainStrength } = useMemo(() => {
    if (lightingMood === 'bright') {
      return {
        tintColor: '#bae6fd',
        rimColor: '#e0f2fe',
        rimIntensity: 3.2,
        rainStrength: 0.15,
      };
    }
    if (lightingMood === 'dusk') {
      return {
        tintColor: '#7c2d12',
        rimColor: '#fbbf24',
        rimIntensity: 2.6,
        rainStrength: 0.35,
      };
    }
    return {
      tintColor: '#1e3a5f',
      rimColor: '#60a5fa',
      rimIntensity: 2.2,
      rainStrength: 1.0,
    };
  }, [lightingMood]);

  const shaderUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(tintColor) },
      uRainStrength: { value: animateRain ? rainStrength : 0 },
    }),
    [],
  );

  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTint.value.set(tintColor);
      materialRef.current.uniforms.uRainStrength.value = animateRain ? rainStrength : 0;
    }
  }, [tintColor, rainStrength, animateRain]);

  useEffect(() => {
    const mat = materialRef.current;
    return () => {
      mat?.dispose();
    };
  }, []);

  useFrame((_, delta) => {
    if (animateRain && materialRef.current) {
      materialRef.current.uniforms.uTime.value += delta;
    }
  });

  return (
    <group position={[-4.66, 2.15, -0.35]} rotation={[0, Math.PI / 2, 0]}>
      {/* Window Frame */}
      <mesh>
        <boxGeometry args={[1.64, 1.38, 0.05]} />
        <meshStandardMaterial color="#0F172A" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Distant City Bokeh Backdrop */}
      {lightingMood !== 'bright' &&
        BOKEH_LIGHTS.map((b, idx) => (
          <mesh key={idx} position={[b.pos[0], b.pos[1], 0.022]}>
            <circleGeometry args={[b.radius, 18]} />
            <meshBasicMaterial color={b.color} transparent opacity={b.opacity} />
          </mesh>
        ))}

      {/* Frosted / Animated Rain Glass Pane */}
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[1.46, 1.22]} />
        {animateRain ? (
          <shaderMaterial
            ref={materialRef}
            vertexShader={RAIN_VERTEX_SHADER}
            fragmentShader={RAIN_FRAGMENT_SHADER}
            uniforms={shaderUniforms}
            transparent
          />
        ) : (
          <meshStandardMaterial
            color={tintColor}
            emissive={rimColor}
            emissiveIntensity={0.35}
            roughness={0.25}
          />
        )}
      </mesh>

      {/* Horizontal Frosted Blinds */}
      {[-0.4, -0.2, 0, 0.2, 0.4].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0.045]}>
          <boxGeometry args={[1.44, 0.024, 0.01]} />
          <meshStandardMaterial color="#1E293B" roughness={0.6} />
        </mesh>
      ))}

      {/* Directional Window Rim Light casting across floorboards & desk edge */}
      <spotLight
        position={[0, 0.1, 0.4]}
        angle={0.85}
        penumbra={0.8}
        intensity={rimIntensity}
        distance={9}
        color={rimColor}
      />
    </group>
  );
}
