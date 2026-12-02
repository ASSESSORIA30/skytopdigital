'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { symbolPaths } from '@/components/brand/logo-data';

/**
 * SKYTOP AERO hero: the SkyTop symbol as three layers of liquid glass floating in a daylight sky.
 * The glass refracts the sky behind it (transmission), with an iridescent sheen and blue attenuation.
 * The pieces assemble on load, tilt toward the pointer and spread apart in depth as the visitor scrolls.
 *
 * `progressRef` (0..1) is the hero scroll progress, written by the parent (no re-renders).
 */
export interface HeroSceneProps {
  progressRef: React.RefObject<number>;
  reducedMotion: boolean;
  quality: 'high' | 'low';
  /** Render one assembled frame and stop (used to produce the static poster). */
  still?: boolean;
}

const SVG_CENTER = new THREE.Vector2(476, 485);
const SVG_SCALE = 1 / 260;

function shapesFrom(d: string) {
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}

function useLayerGeometry(d: string, depth: number, bevel = 9) {
  return useMemo(() => {
    const geo = new THREE.ExtrudeGeometry(shapesFrom(d), {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.8,
      bevelSegments: 8,
      curveSegments: 32,
    });
    geo.translate(-SVG_CENTER.x, -SVG_CENTER.y, -depth / 2);
    geo.scale(SVG_SCALE, SVG_SCALE, SVG_SCALE);
    // SVG is y-down: rotating 180° around X flips y without mirroring (keeps face winding valid).
    geo.rotateX(Math.PI);
    geo.computeVertexNormals();
    return geo;
  }, [d, depth, bevel]);
}

/** The daylight sky as a backdrop plane, so the glass has something real to refract. */
function SkyBackdrop() {
  const loaded = useLoader(THREE.TextureLoader, '/aero/sky.webp');
  // Work on a copy: the loader's cached texture must not be mutated.
  const tex = useMemo(() => {
    const t = loaded.clone();
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  }, [loaded]);
  const { viewport } = useThree();
  const v = viewport.getCurrentViewport(undefined, [0, 0, -6]);
  const aspect = 2560 / 1600;
  const w = Math.max(v.width, v.height * aspect) * 1.25;
  return (
    <mesh position={[0, 0.4, -6]}>
      <planeGeometry args={[w, w / aspect]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

function GlassSymbol({ progressRef, reducedMotion, still }: Omit<HeroSceneProps, 'quality'>) {
  const group = useRef<THREE.Group>(null);
  const peak = useRef<THREE.Mesh>(null);
  const ribbon = useRef<THREE.Mesh>(null);
  const core = useRef<THREE.Mesh>(null);
  const base = useRef<THREE.Mesh>(null);
  const born = useRef<number | null>(null);
  const { pointer, invalidate } = useThree();

  const peakGeo = useLayerGeometry(symbolPaths.peak, 64);
  const ribbonGeo = useLayerGeometry(symbolPaths.ribbon, 40, 7);
  const coreGeo = useLayerGeometry(symbolPaths.core, 50);
  const baseGeo = useLayerGeometry(symbolPaths.base, 72);
  useEffect(() => () => [peakGeo, ribbonGeo, coreGeo, baseGeo].forEach((g) => g.dispose()), [peakGeo, ribbonGeo, coreGeo, baseGeo]);

  const layers = useMemo(
    () => [
      { ref: ribbon, z: 0.34, from: new THREE.Vector3(-2.2, -0.4, 1.4), lift: 0.2 },
      { ref: peak, z: 0.12, from: new THREE.Vector3(0.5, 2.6, -0.4), lift: 1.0 },
      { ref: core, z: 0.0, from: new THREE.Vector3(2.4, 0.2, -1), lift: -0.15 },
      { ref: base, z: -0.16, from: new THREE.Vector3(-1.4, -2.4, -1.6), lift: -0.9 },
    ],
    [],
  );

  useEffect(() => {
    if (still) invalidate();
  }, [still, invalidate]);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    if (born.current === null) born.current = state.clock.elapsedTime;
    const age = state.clock.elapsedTime - born.current;
    const settled = reducedMotion || still;
    const progress = settled ? 0 : (progressRef.current ?? 0);
    layers.forEach((l, i) => {
      const m = l.ref.current;
      if (!m) return;
      const t = settled ? 1 : THREE.MathUtils.clamp((age - 0.1 - i * 0.16) / 1.7, 0, 1);
      const e = 1 - Math.pow(2, -10 * t);
      const spread = progress * progress;
      m.position.set(
        THREE.MathUtils.lerp(l.from.x, 0, e),
        THREE.MathUtils.lerp(l.from.y, 0, e) + spread * l.lift * 1.5,
        THREE.MathUtils.lerp(l.from.z, l.z, e) + spread * l.z * 7,
      );
      m.rotation.z = (1 - e) * (i % 2 ? 0.45 : -0.45);
    });
    if (settled) {
      g.rotation.set(0.06, -0.32, 0);
      return;
    }
    const k = 1 - Math.pow(0.002, delta);
    g.rotation.y += (pointer.x * 0.4 + Math.sin(age * 0.3) * 0.1 - 0.32 - g.rotation.y) * k;
    g.rotation.x += (-pointer.y * 0.18 + 0.06 - g.rotation.x) * k;
    g.position.y = Math.sin(age * 0.7) * 0.07 + progress * 0.6;
  });

  // Liquid glass: transmission with back-face refraction, slight chromatic aberration and an
  // iridescent film. Tints stay light so the sky reads through; depth comes from attenuation.
  const glass = {
    samples: 6,
    resolution: 512,
    transmission: 1,
    roughness: 0.04,
    thickness: 0.55,
    ior: 1.4,
    chromaticAberration: 0.08,
    anisotropicBlur: 0.12,
    distortion: 0.15,
    distortionScale: 0.4,
    temporalDistortion: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    iridescence: 0.7,
    iridescenceIOR: 1.3,
    iridescenceThicknessRange: [150, 480] as [number, number],
    backside: true,
    backsideThickness: 0.3,
  };
  return (
    <group ref={group} scale={0.66}>
      <mesh ref={base} geometry={baseGeo}>
        <MeshTransmissionMaterial {...glass} color="#7cb9ff" attenuationColor="#2f7fe0" attenuationDistance={2.2} />
      </mesh>
      <mesh ref={core} geometry={coreGeo}>
        <MeshTransmissionMaterial {...glass} color="#8cc4ff" attenuationColor="#1d6fd8" attenuationDistance={1.8} />
      </mesh>
      <mesh ref={peak} geometry={peakGeo}>
        <MeshTransmissionMaterial {...glass} color="#d4f1ff" attenuationColor="#31c8ff" attenuationDistance={2.6} />
      </mesh>
      <mesh ref={ribbon} geometry={ribbonGeo}>
        {/* Frosted white glass for the "S" ribbon, like the white band of the logo. */}
        <MeshTransmissionMaterial {...glass} samples={10} roughness={0.16} anisotropicBlur={0.14} color="#ffffff" attenuationColor="#ffffff" attenuationDistance={4} iridescence={0.4} />
      </mesh>
    </group>
  );
}

/** A few small glass droplets in orbit: depth cues for the "spatial" feeling. */
function Droplets({ count, reducedMotion }: { count: number; reducedMotion: boolean }) {
  const refs = useRef<THREE.Mesh[]>([]);
  const seeds = useMemo(
    () => Array.from({ length: count }, (_, i) => ({ r: 2.1 + (i % 3) * 0.55, s: 0.06 + (i % 4) * 0.035, a: (i / count) * Math.PI * 2, y: ((i * 37) % 10) / 10 - 0.5, sp: 0.08 + (i % 5) * 0.02 })),
    [count],
  );
  useFrame((state) => {
    const t = reducedMotion ? 0 : state.clock.elapsedTime;
    refs.current.forEach((m, i) => {
      const s = seeds[i]!;
      const a = s.a + t * s.sp;
      m.position.set(Math.cos(a) * s.r, s.y * 2 + Math.sin(t * 0.6 + i) * 0.08, Math.sin(a) * s.r * 0.5 - 0.6);
    });
  });
  return (
    <>
      {seeds.map((s, i) => (
        <mesh key={i} ref={(m) => { if (m) refs.current[i] = m; }} scale={s.s}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshPhysicalMaterial transmission={1} roughness={0.02} thickness={0.6} ior={1.33} iridescence={0.6} color="#e6f6ff" />
        </mesh>
      ))}
    </>
  );
}

export default function HeroScene({ progressRef, reducedMotion, quality, still }: HeroSceneProps) {
  return (
    <Canvas
      dpr={quality === 'high' ? [1, 1.75] : [1, 1.25]}
      camera={{ position: [0, 0.1, 6.2], fov: 36, near: 0.1, far: 50 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: Boolean(still), toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1 }}
      frameloop={reducedMotion || still ? 'demand' : 'always'}
      aria-hidden
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-5, -2, 3]} intensity={0.8} color="#9adfff" />
      <Environment resolution={256} frames={1}>
        {/* Daylight studio: a bright sky dome strip, a cool fill and a warm sun spot for reflections. */}
        <Lightformer form="rect" intensity={6} color="#ffffff" position={[0, 5, -2]} rotation-x={Math.PI / 2} scale={[12, 6, 1]} />
        <Lightformer form="rect" intensity={2.2} color="#9adfff" position={[-6, 1, 1]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#0085f4" position={[6, -1, 0]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="circle" intensity={6} color="#fff6e0" position={[3, 4, 4]} scale={1.2} />
      </Environment>
      <SkyBackdrop />
      <group position={[quality === 'high' ? 1.55 : 0, -0.05, 0]}>
        <GlassSymbol progressRef={progressRef} reducedMotion={reducedMotion} still={still} />
        <Droplets count={quality === 'high' ? 9 : 5} reducedMotion={reducedMotion || Boolean(still)} />
      </group>
    </Canvas>
  );
}
