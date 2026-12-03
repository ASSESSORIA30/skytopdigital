import { gsap } from 'gsap';
import * as THREE from 'three';
import type { JourneyState, Layout } from './config';
import type { Rig, buildPaths } from './choreography';
import type { PanelNodes } from './panels';
import { SLABS, type SlabNodes } from './slabs';

/**
 * Everything that changes every frame, kept out of React: plain functions that mutate three objects.
 * No allocation happens in here (scratch vectors are module-level).
 */
const vPos = new THREE.Vector3();
const vSubject = new THREE.Vector3();
const vDir = new THREE.Vector3();
const vRight = new THREE.Vector3();
const vUp = new THREE.Vector3();
const vLook = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const INTRO_OFFSET = new THREE.Vector3(-3.4, 1.3, 3.2);

/** Per-canvas mutable state of the frame loop. */
export interface FrameState {
  timeline: gsap.core.Timeline | null;
  /** Arrival: 0 = scattered, 1 = in place. */
  intro: { cam: number; slabs: { v: number }[] };
  focus: THREE.Vector3;
  pointer: { x: number; y: number };
  clock: number;
  frames: number;
  ready: boolean;
  lastProgress: number;
  lastActive: number;
}

export const createFrameState = (settled: boolean): FrameState => ({
  timeline: null,
  intro: { cam: settled ? 1 : 0, slabs: SLABS.map(() => ({ v: settled ? 1 : 0 })) },
  focus: new THREE.Vector3(),
  pointer: { x: 0, y: 0 },
  clock: 0,
  frames: 0,
  ready: false,
  lastProgress: -1,
  lastActive: -2,
});

export function setSlabNode(rig: Rig, index: number, part: keyof SlabNodes, node: THREE.Group | null) {
  const entry = rig.slabs[index];
  if (entry) entry[part] = node;
}
export function setPanelNode<K extends keyof PanelNodes>(rig: Rig, index: number, part: K, value: PanelNodes[K]) {
  const entry = rig.panels[index];
  if (entry) entry[part] = value;
}
export function setFloorPrice(rig: Rig, material: THREE.MeshStandardMaterial | null) {
  rig.floorPrice = material;
}
export function bindInvalidate(journey: JourneyState, invalidate: (() => void) | null) {
  journey.invalidate = invalidate;
}
export function setTimeline(frame: FrameState, timeline: gsap.core.Timeline | null) {
  frame.timeline = timeline;
  frame.lastProgress = -1;
}
export function setFov(camera: THREE.Camera, fov: number) {
  const cam = camera as THREE.PerspectiveCamera;
  if (cam.fov === fov) return;
  cam.fov = fov;
  cam.updateProjectionMatrix();
}

/** Real video only on the panel that is on stage, and never while motion is paused. */
export function syncFocus(rig: Rig, frame: FrameState, active: number, paused: boolean) {
  const currentPanel = active - 2;
  const showingProject = currentPanel >= 0 && currentPanel < rig.panels.length;
  rig.panels.forEach((panel, index) => {
    const focused = index === currentPanel;
    // Keep other projects' screens out of the active project's shot.
    if (panel.outer && panel.focus) panel.outer.visible = !showingProject || focused;
    panel.focus?.(!paused && focused);
  });
  frame.lastActive = paused ? -2 : active;
}

/** The arrival: the camera glides to the viewpoint while each slab turns into place. */
export function playIntro(frame: FrameState, skip: boolean) {
  const state = frame.intro;
  if (skip) {
    state.cam = 1;
    for (const slab of state.slabs) slab.v = 1;
    return null;
  }
  const tl = gsap.timeline();
  tl.to(state, { cam: 1, duration: 3.8, ease: 'power3.inOut' }, 0);
  state.slabs.forEach((slab, i) => tl.to(slab, { v: 1, duration: 2.6, ease: 'expo.out' }, 0.7 + i * 0.16));
  return tl;
}

export interface StepArgs {
  rig: Rig;
  frame: FrameState;
  journey: JourneyState;
  paths: ReturnType<typeof buildPaths>;
  camera: THREE.Camera;
  layout: Layout;
  delta: number;
  paused: boolean;
  still: boolean;
  /** Development aid (?dim=top): plan view of the room with a marker where the journey camera is. */
  marker?: THREE.Object3D | null;
}

/** One frame. Returns true the first time enough frames have been drawn to show the canvas. */
export function step({ rig, frame, journey, paths, camera, layout, delta, paused, still, marker }: StepArgs): boolean {
  const tl = frame.timeline;
  if (!tl) return false;
  const dt = Math.min(delta, 0.1);
  if (!paused && !still) frame.clock += dt;
  const time = frame.clock;

  // 1. scroll → timeline
  const progress = still ? 0 : journey.progress;
  if (progress !== frame.lastProgress) {
    tl.progress(progress);
    frame.lastProgress = progress;
  }

  // 2. focused panel → real video only there
  if (!still && !paused && journey.active !== frame.lastActive) syncFocus(rig, frame, journey.active, false);

  // 3. camera along the route, framing the subject off-centre
  const cam = camera as THREE.PerspectiveCamera;
  const last = paths.shots.length - 1;
  const u = THREE.MathUtils.clamp(rig.cam.u, 0, last);
  paths.position.getPoint(u / last, vPos);
  paths.subject.getPoint(u / last, vSubject);
  const i0 = Math.min(Math.floor(u), last - 1);
  const f = u - i0;
  const n0 = paths.shots[i0]!.n;
  const n1 = paths.shots[i0 + 1]!.n;
  const nx = n0[0] + (n1[0] - n0[0]) * f;
  const ny = n0[1] + (n1[1] - n0[1]) * f;

  vPos.addScaledVector(INTRO_OFFSET, (1 - frame.intro.cam) * (layout === 'tall' ? 0.6 : 1));

  // pointer parallax with weight (exponential damping), released while paused
  const k = 1 - Math.exp(-dt * 2.4);
  frame.pointer.x += ((paused || still ? 0 : journey.px) - frame.pointer.x) * k;
  frame.pointer.y += ((paused || still ? 0 : journey.py) - frame.pointer.y) * k;

  vDir.copy(vSubject).sub(vPos);
  const dist = Math.max(vDir.length(), 1e-3);
  vDir.divideScalar(dist);
  vRight.crossVectors(vDir, UP).normalize();
  vUp.crossVectors(vRight, vDir);
  const amp = layout === 'tall' ? 0.18 : 0.5;
  vPos.addScaledVector(vRight, frame.pointer.x * amp).addScaledVector(vUp, frame.pointer.y * amp * 0.55);
  // a slow drift so the frame is never perfectly frozen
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
  frame.focus.copy(vPos).addScaledVector(vDir, Math.min(dist, 16));
  if (marker) {
    marker.position.copy(vPos);
    marker.lookAt(vLook);
    cam.up.set(0, 0, -1);
    cam.position.set(2, 118, -10);
    cam.lookAt(2, 0, -10);
  }

  // 4. slabs: arrival, idle float and a slight lean toward the pointer
  for (let i = 0; i < SLABS.length; i++) {
    const def = SLABS[i]!;
    const inner = rig.slabs[i]?.inner;
    if (!inner) continue;
    const scattered = 1 - (frame.intro.slabs[i]?.v ?? 1);
    inner.rotation.y = THREE.MathUtils.degToRad(def.introYaw) * scattered + frame.pointer.x * 0.05 + Math.sin(time * 0.31 + def.phase) * 0.012;
    inner.rotation.x = -frame.pointer.y * 0.035 + Math.sin(time * 0.27 + def.phase * 2) * 0.01 + scattered * 0.12;
    inner.position.y = Math.sin(time * 0.5 + def.phase) * 0.012 - scattered * 0.22;
    inner.position.z = scattered * (i % 2 ? 0.5 : -0.4);
  }
  for (let i = 0; i < rig.panels.length; i++) {
    const inner = rig.panels[i]?.inner;
    if (inner) inner.position.y = Math.sin(time * 0.45 + i * 1.9) * 0.05;
  }

  // 5. first frames on screen → the canvas can fade in and the arrival can begin
  if (!frame.ready) {
    frame.frames += 1;
    if (frame.frames >= 3) {
      frame.ready = true;
      return true;
    }
  }
  return false;
}
