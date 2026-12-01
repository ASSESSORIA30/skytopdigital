'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { symbolPaths } from '@/components/brand/logo-data';

/**
 * ALTITUD hero: the SkyTop symbol rebuilt as three extruded layers (peak, ribbon, base) floating over
 * a sea of clouds at night. The pieces assemble on load ("fold"), tilt toward the pointer, and on
 * scroll the camera climbs while the layers separate — the "altitude" metaphor.
 *
 * `progress` (0..1) is the hero scroll progress, written by the parent through a ref (no re-renders).
 */

export interface HeroSceneProps {
  progressRef: React.RefObject<number>;
  reducedMotion: boolean;
  quality: 'high' | 'low';
}

const SVG_CENTER = new THREE.Vector2(476, 485);
const SVG_SCALE = 1 / 260;

function shapesFrom(d: string) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}

/** Extruded geometry, centered on the symbol and converted from SVG (y-down) to 3D (y-up). */
function useLayerGeometry(d: string, depth: number) {
  return useMemo(() => {
    const geo = new THREE.ExtrudeGeometry(shapesFrom(d), {
      depth,
      bevelEnabled: true,
      bevelThickness: 6,
      bevelSize: 5,
      bevelSegments: 4,
      curveSegments: 24,
    });
    geo.translate(-SVG_CENTER.x, -SVG_CENTER.y, -depth / 2);
    geo.scale(SVG_SCALE, SVG_SCALE, SVG_SCALE);
    // SVG is y-down: rotating 180° around X flips y without mirroring (keeps face winding valid).
    geo.rotateX(Math.PI);
    geo.computeVertexNormals();
    return geo;
  }, [d, depth]);
}

/** Vertical colour ramp baked into vertex colours (keeps the logo's gradients without textures). */
function applyGradient(geo: THREE.BufferGeometry, top: string, bottom: string) {
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const a = new THREE.Color(top), b = new THREE.Color(bottom), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - box.min.y) / (box.max.y - box.min.y || 1);
    c.copy(b).lerp(a, t);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function Symbol3D({ progressRef, reducedMotion }: Omit<HeroSceneProps, 'quality'>) {
  const group = useRef<THREE.Group>(null);
  const peak = useRef<THREE.Mesh>(null);
  const ribbon = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null);
  const base = useRef<THREE.Mesh>(null);
  const born = useRef<number | null>(null);
  const { pointer } = useThree();

  const peakGeo = useLayerGeometry(symbolPaths.peak, 70);
  const ribbonGeo = useLayerGeometry(symbolPaths.ribbon, 46);
  const coreGeo = useLayerGeometry(symbolPaths.core, 54);
  const baseGeo = useLayerGeometry(symbolPaths.base, 80);
  useMemo(() => {
    applyGradient(peakGeo, '#3CD2FF', '#0784F8');
    applyGradient(ribbonGeo, '#F6FDFF', '#A6E2FF');
    applyGradient(coreGeo, '#0A4FA3', '#022A6E');
    applyGradient(baseGeo, '#05328A', '#011A50');
  }, [peakGeo, ribbonGeo, coreGeo, baseGeo]);

  useEffect(() => () => [peakGeo, ribbonGeo, coreGeo, baseGeo].forEach((g) => g.dispose()), [peakGeo, ribbonGeo, coreGeo, baseGeo]);

  // Assembled z-positions (front to back: ribbon, peak, core, base) and the "exploded" offsets.
  const layers = useMemo(
    () => [
      { ref: ribbon, z: 0.32, from: new THREE.Vector3(-2.4, -0.6, 1.6), lift: 0.15 },
      { ref: peak, z: 0.12, from: new THREE.Vector3(0.4, 2.8, -0.6), lift: 1.1 },
      { ref: core, z: 0.02, from: new THREE.Vector3(2.6, 0.2, -1.2), lift: -0.2 },
      { ref: base, z: -0.14, from: new THREE.Vector3(-1.6, -2.6, -1.8), lift: -1.0 },
    ],
    [],
  );

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    if (born.current === null) born.current = state.clock.elapsedTime;
    const age = state.clock.elapsedTime - born.current;
    // Assembly: 0 → 1 over ~2.2s, staggered per layer, expo-out.
    const progress = reducedMotion ? 0 : (progressRef.current ?? 0);
    layers.forEach((l, i) => {
      const m = l.ref.current;
      if (!m) return;
      const t = reducedMotion ? 1 : THREE.MathUtils.clamp((age - 0.15 - i * 0.18) / 1.6, 0, 1);
      const e = 1 - Math.pow(2, -10 * t);
      const spread = progress * progress;
      m.position.set(
        THREE.MathUtils.lerp(l.from.x, 0, e),
        THREE.MathUtils.lerp(l.from.y, 0, e) + spread * l.lift * 1.6,
        THREE.MathUtils.lerp(l.from.z, l.z, e) + spread * (l.z * 6),
      );
      m.rotation.z = (1 - e) * (i % 2 ? 0.5 : -0.5);
      const mat = m.material as THREE.MeshPhysicalMaterial;
      mat.opacity = Math.min(1, t * 1.4);
    });
    if (reducedMotion) return;
    // Pointer tilt + slow breathing.
    const k = 1 - Math.pow(0.001, delta);
    const targetY = pointer.x * 0.35 + Math.sin(age * 0.25) * 0.08 - 0.25;
    const targetX = -pointer.y * 0.2 + 0.05;
    g.rotation.y += (targetY - g.rotation.y) * k;
    g.rotation.x += (targetX - g.rotation.x) * k;
    g.position.y = Math.sin(age * 0.6) * 0.06 + progress * 0.8;
  });

  const shared = { transparent: true, vertexColors: true } as const;
  return (
    <group ref={group} rotation={[0.05, -0.25, 0]} scale={0.84} position-x={0.25}>
      <mesh ref={base} geometry={baseGeo}>
        <meshPhysicalMaterial {...shared} metalness={0.55} roughness={0.35} clearcoat={0.6} clearcoatRoughness={0.25} />
      </mesh>
      <mesh ref={core} geometry={coreGeo}>
        <meshPhysicalMaterial {...shared} metalness={0.5} roughness={0.3} clearcoat={0.8} />
      </mesh>
      <mesh ref={peak} geometry={peakGeo}>
        <meshPhysicalMaterial {...shared} metalness={0.1} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} iridescence={0.35} iridescenceIOR={1.3} />
      </mesh>
      <mesh ref={ribbon} geometry={ribbonGeo}>
        <meshPhysicalMaterial {...shared} metalness={0} roughness={0.22} sheen={1} sheenColor="#DFF7FF" clearcoat={0.7} emissive="#CDEFFF" emissiveIntensity={0.38} />
      </mesh>
    </group>
  );
}

/** Night cloud sea: a large plane with animated fbm noise, lit from above by a cyan horizon. */
const cloudShader = {
  uniforms: { uTime: { value: 0 }, uRise: { value: 0 } },
  vertexShader: /* glsl */ `
    varying vec2 vUv; varying vec3 vWorld;
    void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }
  `,
  fragmentShader: /* glsl */ `
    uniform float uTime; uniform float uRise; varying vec2 vUv; varying vec3 vWorld;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
    float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
    void main(){
      vec2 p = vWorld.xz * 0.18 + vec2(uTime*0.012, uTime*0.02);
      float n = fbm(p + fbm(p*1.7 - uTime*0.01));
      float d = smoothstep(0.38, 0.85, n);
      float dist = length(vWorld.xz) ;
      float fade = 1.0 - smoothstep(6.0, 22.0, dist);
      vec3 deep = vec3(0.016,0.043,0.141);
      vec3 lit = mix(vec3(0.05,0.16,0.42), vec3(0.62,0.88,1.0), pow(d, 3.0));
      vec3 col = mix(deep, lit, d);
      float alpha = d * fade * (1.0 - uRise*0.6);
      gl_FragColor = vec4(col, alpha);
    }
  `,
};

function CloudSea({ progressRef, reducedMotion }: Omit<HeroSceneProps, 'quality'>) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => THREE.UniformsUtils.clone(cloudShader.uniforms), []);
  useFrame((state) => {
    if (!mat.current) return;
    if (!reducedMotion) mat.current.uniforms.uTime!.value = state.clock.elapsedTime;
    mat.current.uniforms.uRise!.value = progressRef.current ?? 0;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.3, 0]}>
      <planeGeometry args={[60, 60, 1, 1]} />
      <shaderMaterial ref={mat} uniforms={uniforms} vertexShader={cloudShader.vertexShader} fragmentShader={cloudShader.fragmentShader} transparent depthWrite={false} />
    </mesh>
  );
}

/** Deterministic PRNG (mulberry32): the same sky on every render, and pure for React. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Stars({ count }: { count: number }) {
  const geo = useMemo(() => {
    const rand = mulberry32(20261201);
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 18 + rand() * 12;
      const th = rand() * Math.PI * 2;
      const ph = rand() * Math.PI * 0.45;
      p.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) - 2, r * Math.sin(ph) * Math.sin(th) - 6], i * 3);
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    return g;
  }, [count]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.06} sizeAttenuation color="#CFEFFF" transparent opacity={0.75} depthWrite={false} />
    </points>
  );
}

function CameraRig({ progressRef, reducedMotion }: Omit<HeroSceneProps, 'quality'>) {
  useFrame(({ camera }, delta) => {
    const p = reducedMotion ? 0 : (progressRef.current ?? 0);
    const k = 1 - Math.pow(0.0005, delta);
    // Climb: the camera rises above the symbol and tilts down as the visitor scrolls.
    camera.position.y += (0.2 + p * 3.2 - camera.position.y) * k;
    camera.position.z += (6.4 - p * 1.2 - camera.position.z) * k;
    camera.lookAt(0, p * 1.4, 0);
  });
  return null;
}

export default function HeroScene({ progressRef, reducedMotion, quality }: HeroSceneProps) {
  return (
    <Canvas
      dpr={quality === 'high' ? [1, 1.75] : [1, 1.25]}
      camera={{ position: [0, 0.2, 6.4], fov: 38, near: 0.1, far: 100 }}
      gl={{ antialias: quality === 'high', alpha: true, powerPreference: 'high-performance' }}
      frameloop={reducedMotion ? 'demand' : 'always'}
      aria-hidden
    >
      <fog attach="fog" args={['#040b24', 9, 30]} />
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 5, 4]} intensity={1.6} color="#dff6ff" />
      <pointLight position={[-4, -1, 3]} intensity={18} color="#31c8ff" distance={12} />
      <pointLight position={[3.5, -2.5, 2]} intensity={10} color="#2e9bff" distance={10} />
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3} color="#9adffe" position={[0, 4, -3]} scale={[10, 1.4, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#0085f4" position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="ring" intensity={2} color="#ffffff" position={[4, 2, 3]} scale={1.6} />
      </Environment>
      <CameraRig progressRef={progressRef} reducedMotion={reducedMotion} />
      <Symbol3D progressRef={progressRef} reducedMotion={reducedMotion} />
      <CloudSea progressRef={progressRef} reducedMotion={reducedMotion} />
      <Stars count={quality === 'high' ? 1400 : 500} />
    </Canvas>
  );
}
