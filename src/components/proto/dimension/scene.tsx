'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import type { ProtoProject } from '../types';
import { HERO, type JourneyState, type Layout, type Quality } from './config';
import { buildJourney, buildPaths, createRig, type Rig } from './choreography';
import { bindInvalidate, createFrameState, playIntro, setFloorPrice, setFov, setPanelNode, setSlabNode, setTimeline, step, syncFocus, type FrameState } from './frame';
import { FloorPrice, Panels, type PanelNodes } from './panels';
import { Slabs, useBuiltSlabs, type SlabNodes } from './slabs';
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

function Stage({ journey, projects, price, perMonth, quality, mode, paused, onReady }: DimensionCanvasProps) {
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const layout: Layout = size.width / Math.max(size.height, 1) < 0.85 ? 'tall' : 'wide';
  const hero = HERO[layout];
  const built = useBuiltSlabs(quality);
  const paths = useMemo(() => buildPaths(layout), [layout]);
  const still = mode === 'still';

  const rig = useRef<Rig>(null);
  if (rig.current === null) rig.current = createRig();
  const frame = useRef<FrameState>(null);
  if (frame.current === null) frame.current = createFrameState(still);
  const marker = useRef<THREE.Mesh>(null);
  const [plan] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('dim') === 'top');

  const registerSlab = useCallback((index: number, part: keyof SlabNodes, node: THREE.Group | null) => {
    if (rig.current) setSlabNode(rig.current, index, part, node);
  }, []);
  const registerPanel = useCallback(<K extends keyof PanelNodes>(index: number, part: K, value: PanelNodes[K]) => {
    if (rig.current) setPanelNode(rig.current, index, part, value);
  }, []);
  const registerFloorPrice = useCallback((m: THREE.MeshStandardMaterial | null) => {
    if (rig.current) setFloorPrice(rig.current, m);
  }, []);

  // Build the scroll timeline once the nodes exist; rebuild when the layout (portrait / landscape) flips.
  useEffect(() => {
    const r = rig.current;
    const f = frame.current;
    if (!r || !f) return;
    const tl = buildJourney(r, built, hero);
    setTimeline(f, tl);
    invalidate();
    return () => {
      tl.kill();
      setTimeline(f, null);
    };
  }, [built, hero, invalidate]);

  // Let the DOM layer ask for frames while the loop is on demand (paused motion).
  useEffect(() => {
    const j = journey.current;
    bindInvalidate(j, invalidate);
    return () => bindInvalidate(j, null);
  }, [journey, invalidate]);

  // Video follows the pause control.
  useEffect(() => {
    if (rig.current && frame.current) syncFocus(rig.current, frame.current, journey.current.active, paused || still);
    invalidate();
  }, [paused, still, journey, invalidate]);

  useFrame((state, delta) => {
    const r = rig.current;
    const f = frame.current;
    if (!r || !f) return;
    setFov(state.camera, plan ? 50 : hero.fov);
    const j = journey.current;
    const first = step({ rig: r, frame: f, journey: j, paths, camera: state.camera, layout, delta, paused, still, marker: marker.current });
    if (first) {
      playIntro(f, still || j.progress > 0.02);
      onReady();
    }
  }, -1); // before the reflection, the sun and the sky read the camera

  return (
    <>
      <color attach="background" args={[HAZE]} />
      {plan ? null : <fog attach="fog" args={[HAZE, 20, 125]} />}
      <Sky />
      <Daylight quality={quality} />
      <Sun quality={quality} frameRef={frame} />
      <Floor quality={quality} />
      <Slabs built={built} hero={hero} quality={quality} register={registerSlab} />
      {plan ? (
        <mesh ref={marker}>
          <coneGeometry args={[0.9, 3, 4]} />
          <meshBasicMaterial color="#ff2d55" fog={false} />
        </mesh>
      ) : null}
      {still ? null : (
        <>
          <Panels projects={projects} quality={quality} invalidate={invalidate} register={registerPanel} />
          <FloorPrice price={price} perMonth={perMonth} invalidate={invalidate} register={registerFloorPrice} />
        </>
      )}
    </>
  );
}

export default function DimensionCanvas(props: DimensionCanvasProps) {
  const { quality, mode, paused } = props;
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const maxDpr = quality === 'high' ? 1.55 : 1.15;
  const [dpr, setDpr] = useState(quality === 'high' ? 1.35 : 1);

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

  const frameloop = !visible ? 'never' : mode === 'still' || paused ? 'demand' : 'always';

  return (
    <div ref={wrap} style={{ position: 'absolute', inset: 0 }}>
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
