'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { gsap } from 'gsap';
import * as THREE from 'three';
import type { ProtoProject } from '../types';
import { HERO, type JourneyState, type Layout, type Quality } from './config';
import { buildJourney, buildPaths, createRig, type Rig } from './choreography';
import { FloorPrice, Panels, type PanelNodes } from './panels';
import { SLABS, Slabs, useBuiltSlabs, type SlabNodes } from './slabs';
import { Daylight, Floor, HAZE, Sky, Sun } from './world';

export interface DimensionCanvasProps {
  journey: React.RefObject<JourneyState>;
  projects: ProtoProject[];
  price: string;
  perMonth: string;
  quality: Quality;
  /** 'journey': scroll-driven camera. 'still': the assembled symbol, rendered on demand (reduced motion). */
  mode: 'journey' | 'still';
  paused: boolean;
  onReady: () => void;
}

// Scratch objects: the frame loop never allocates.
const vPos = new THREE.Vector3();
const vSubject = new THREE.Vector3();
const vDir = new THREE.Vector3();
const vRight = new THREE.Vector3();
const vUp = new THREE.Vector3();
const vLook = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const INTRO_OFFSET = new THREE.Vector3(-3.4, 1.3, 3.2);

function Stage({ journey, projects, price, perMonth, quality, mode, paused, onReady }: DimensionCanvasProps) {
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const layout: Layout = size.width / Math.max(size.height, 1) < 0.85 ? 'tall' : 'wide';
  const hero = HERO[layout];
  const built = useBuiltSlabs(quality);

  const rig = useRef<Rig>(null);
  if (rig.current === null) rig.current = createRig();
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const paths = useMemo(() => buildPaths(layout), [layout]);
  const focus = useRef(new THREE.Vector3());
  /** Arrival: 0 = scattered, 1 = found its place. One value per slab plus the camera glide. */
  const intro = useRef({ cam: mode === 'still' ? 1 : 0, slabs: SLABS.map(() => (mode === 'still' ? 1 : 0)) });
  const frames = useRef(0);
  const clock = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });
  const lastProgress = useRef(-1);
  const lastActive = useRef(-2);
  const ready = useRef(false);

  const registerSlab = useCallback((index: number, part: keyof SlabNodes, node: THREE.Group | null) => {
    const entry = rig.current?.slabs[index];
    if (entry) entry[part] = node;
  }, []);
  const registerPanel = useCallback(<K extends keyof PanelNodes>(index: number, part: K, value: PanelNodes[K]) => {
    const entry = rig.current?.panels[index];
    if (entry) entry[part] = value;
  }, []);
  const registerFloorPrice = useCallback((m: THREE.MeshStandardMaterial | null) => {
    if (rig.current) rig.current.floorPrice = m;
  }, []);

  // Build the scroll timeline once the nodes exist; rebuild when the layout (portrait / landscape) flips.
  useEffect(() => {
    const r = rig.current;
    if (!r) return;
    const tl = buildJourney(r, built, hero);
    timeline.current = tl;
    lastProgress.current = -1;
    invalidate();
    return () => {
      tl.kill();
      timeline.current = null;
    };
  }, [built, hero, invalidate]);

  useEffect(() => {
    camera.fov = hero.fov;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, hero.fov, invalidate]);

  // Let the DOM layer ask for frames while the loop is on demand (paused motion).
  useEffect(() => {
    const j = journey.current;
    j.invalidate = invalidate;
    return () => {
      j.invalidate = null;
    };
  }, [journey, invalidate]);

  // Video follows the pause control.
  useEffect(() => {
    const r = rig.current;
    if (!r) return;
    const active = journey.current.active - 2;
    r.panels.forEach((p, i) => p.focus?.(!paused && i === active));
    lastActive.current = paused ? -2 : journey.current.active;
  }, [paused, journey]);

  const startIntro = useCallback(() => {
    const state = intro.current;
    if (mode === 'still' || journey.current.progress > 0.02) {
      state.cam = 1;
      state.slabs.fill(1);
      return;
    }
    const tl = gsap.timeline();
    tl.to(state, { cam: 1, duration: 3.6, ease: 'power3.inOut' }, 0);
    tl.to(state.slabs, { endArray: state.slabs.map(() => 1), duration: 2.8, ease: 'expo.out' }, 0.5);
  }, [mode, journey]);

  useFrame((state, delta) => {
    const r = rig.current;
    const tl = timeline.current;
    if (!r || !tl) return;
    const j = journey.current;
    const still = mode === 'still';
    const dt = Math.min(delta, 0.1);
    if (!paused && !still) clock.current += dt;
    const time = clock.current;

    // 1. scroll → timeline
    const progress = still ? 0 : j.progress;
    if (progress !== lastProgress.current) {
      tl.progress(progress);
      lastProgress.current = progress;
    }

    // 2. focused panel → real video only there
    if (!still && j.active !== lastActive.current && !paused) {
      lastActive.current = j.active;
      r.panels.forEach((p, i) => p.focus?.(i === j.active - 2));
    }

    // 3. camera along the route, framing the subject off-centre
    const cam = state.camera as THREE.PerspectiveCamera;
    const last = paths.shots.length - 1;
    const u = THREE.MathUtils.clamp(r.cam.u, 0, last);
    paths.position.getPoint(u / last, vPos);
    paths.subject.getPoint(u / last, vSubject);
    const i0 = Math.min(Math.floor(u), last - 1);
    const f = u - i0;
    const n0 = paths.shots[i0]!.n;
    const n1 = paths.shots[i0 + 1]!.n;
    const nx = n0[0] + (n1[0] - n0[0]) * f;
    const ny = n0[1] + (n1[1] - n0[1]) * f;

    const arrive = intro.current.cam;
    vPos.addScaledVector(INTRO_OFFSET, (1 - arrive) * (layout === 'tall' ? 0.6 : 1));

    // pointer parallax with weight (critically damped), fading out while paused
    const k = 1 - Math.exp(-dt * 2.4);
    pointer.current.x += ((paused || still ? 0 : j.px) - pointer.current.x) * k;
    pointer.current.y += ((paused || still ? 0 : j.py) - pointer.current.y) * k;

    vDir.copy(vSubject).sub(vPos);
    const dist = Math.max(vDir.length(), 1e-3);
    vDir.divideScalar(dist);
    vRight.crossVectors(vDir, UP).normalize();
    vUp.crossVectors(vRight, vDir);
    const amp = layout === 'tall' ? 0.18 : 0.5;
    vPos.addScaledVector(vRight, pointer.current.x * amp).addScaledVector(vUp, pointer.current.y * amp * 0.55);
    // gentle handheld drift so the frame never freezes
    vPos.addScaledVector(vRight, Math.sin(time * 0.21) * 0.07).addScaledVector(vUp, Math.sin(time * 0.17 + 1.3) * 0.05);

    cam.position.copy(vPos);
    vDir.copy(vSubject).sub(vPos).normalize();
    vRight.crossVectors(vDir, UP).normalize();
    vUp.crossVectors(vRight, vDir);
    const tanV = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    const tanH = tanV * cam.aspect;
    vLook.copy(vDir).addScaledVector(vRight, -nx * tanH).addScaledVector(vUp, -ny * tanV).normalize();
    vLook.multiplyScalar(dist).add(vPos);
    cam.lookAt(vLook);
    focus.current.copy(vPos).addScaledVector(vDir, Math.min(dist, 16));

    // 4. slabs: arrival, idle float and a slight lean toward the pointer
    for (let i = 0; i < SLABS.length; i++) {
      const def = SLABS[i]!;
      const inner = r.slabs[i]?.inner;
      if (!inner) continue;
      const a = intro.current.slabs[i] ?? 1;
      const scattered = 1 - a;
      inner.rotation.y = THREE.MathUtils.degToRad(def.introYaw) * scattered + pointer.current.x * 0.05 + Math.sin(time * 0.31 + def.phase) * 0.012;
      inner.rotation.x = -pointer.current.y * 0.035 + Math.sin(time * 0.27 + def.phase * 2) * 0.01 + scattered * 0.12;
      inner.position.y = Math.sin(time * 0.5 + def.phase) * 0.012 - scattered * 0.22;
      inner.position.z = scattered * (i % 2 ? 0.5 : -0.4);
    }
    for (let i = 0; i < r.panels.length; i++) {
      const inner = r.panels[i]?.inner;
      if (inner) inner.position.y = Math.sin(time * 0.45 + i * 1.9) * 0.05;
    }

    // 5. first frames on screen → fade the canvas in and begin the arrival
    if (!ready.current) {
      frames.current += 1;
      if (frames.current >= 3) {
        ready.current = true;
        startIntro();
        onReady();
      }
    }
  });

  return (
    <>
      <color attach="background" args={[HAZE]} />
      <fog attach="fog" args={[HAZE, 26, 150]} />
      <Sky />
      <Daylight quality={quality} />
      <Sun quality={quality} focusRef={focus} />
      <Floor />
      <Slabs built={built} hero={hero} quality={quality} register={registerSlab} />
      {mode === 'journey' ? (
        <>
          <Panels projects={projects} quality={quality} invalidate={invalidate} register={registerPanel} />
          <FloorPrice price={price} perMonth={perMonth} invalidate={invalidate} register={registerFloorPrice} />
        </>
      ) : null}
    </>
  );
}

export default function DimensionCanvas(props: DimensionCanvasProps) {
  const { quality, mode, paused } = props;
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const maxDpr = quality === 'high' ? 1.75 : 1.3;
  const [dpr, setDpr] = useState(quality === 'high' ? 1.5 : 1.15);

  // Stop rendering when the stage is off screen or the tab is hidden.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let onScreen = true;
    const update = () => setVisible(onScreen && document.visibilityState === 'visible');
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true;
      update();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  const frameloop = mode === 'still' || paused ? 'demand' : visible ? 'always' : 'never';

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        aria-hidden
        tabIndex={-1}
        shadows="percentage"
        dpr={dpr}
        frameloop={frameloop}
        camera={{ position: [0, 1.9, 14], fov: 32, near: 0.2, far: 600 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.02 }}
        onCreated={({ gl }) => {
          // Refraction buffer at reduced resolution: frosted and tinted glass does not need full res.
          gl.transmissionResolutionScale = quality === 'high' ? 0.75 : 0.5;
        }}
      >
        <PerformanceMonitor
          ms={300}
          iterations={8}
          flipflops={3}
          onChange={({ factor }) => setDpr(Math.round((1 + (maxDpr - 1) * factor) * 20) / 20)}
          onFallback={() => setDpr(1)}
        />
        <Stage {...props} />
      </Canvas>
    </div>
  );
}
