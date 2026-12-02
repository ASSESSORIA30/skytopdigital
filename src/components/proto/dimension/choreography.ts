import { gsap } from 'gsap';
import * as THREE from 'three';
import { BEATS, DURATION, HERO, type HeroStage, type Layout, type V3 } from './config';
import { STAGES, type PanelNodes } from './panels';
import { SLABS, alignedPose, type BuiltSlab, type SlabId, type SlabNodes } from './slabs';

/**
 * The journey as data: where the camera stands at each beat, what it frames and where on screen,
 * and how every slab and panel is posed. One GSAP timeline (DURATION long) is built from it and
 * scrubbed by the scroll progress.
 */
export interface Rig {
  slabs: SlabNodes[];
  panels: PanelNodes[];
  floorPrice: THREE.MeshStandardMaterial | null;
  /** Camera playhead along the beats (0..BEATS.length-1), tweened by the timeline. */
  cam: { u: number };
}

export const createRig = (): Rig => ({
  slabs: SLABS.map(() => ({ outer: null, inner: null })),
  panels: STAGES.map(() => ({ outer: null, inner: null, reveal: null, focus: null })),
  floorPrice: null,
  cam: { u: 0 },
});

interface Shot {
  /** Camera position. */
  p: V3;
  /** Subject the shot is about. */
  s: V3;
  /** Where the subject sits on screen (NDC, x right, y up). */
  n: readonly [number, number];
}

const WIDE: readonly Shot[] = [
  { p: HERO.wide.cam, s: [0, 2.35, 0], n: [0, 0] },
  { p: [-1.6, 2.1, 4.2], s: [3.9, 2.6, -0.8], n: [0.44, -0.02] },
  { p: [3.4, 2.5, -11.5], s: [10.6, 4.25, -27.5], n: [0.43, 0.04] },
  { p: [2.5, 1.5, -15.5], s: [-9.5, 3.0, -19.5], n: [-0.45, 0] },
  { p: [-5.0, 5.4, -19], s: [-1.0, 1.0, -27.5], n: [0.36, -0.06] },
  { p: [3.2, 2.6, -26.5], s: [12.2, 3.7, -34.5], n: [-0.42, 0] },
  { p: [6.2, 4.8, -29], s: [0.4, 9.4, -44.5], n: [0.4, 0.04] },
  { p: [2, 11.5, -1], s: [1.2, 0, -12.5], n: [-0.3, -0.3] },
];

/** Portrait screens: same route, a little farther from each subject, subject in the upper part (text sits below). */
function tallFrom(shots: readonly Shot[]): Shot[] {
  return shots.map((shot, i) => {
    if (i === 0) return { p: HERO.tall.cam, s: [0, 2.2, 0], n: [0, 0] };
    const k = i === shots.length - 1 ? 1.35 : i === 1 ? 1.25 : 1.18;
    const p: V3 = [shot.s[0] + (shot.p[0] - shot.s[0]) * k, Math.max(1.3, shot.s[1] + (shot.p[1] - shot.s[1]) * k), shot.s[2] + (shot.p[2] - shot.s[2]) * k];
    return { p, s: shot.s, n: [0, i === shots.length - 1 ? 0.12 : 0.3] };
  });
}

export const SHOTS: Record<Layout, readonly Shot[]> = { wide: WIDE, tall: tallFrom(WIDE) };

interface Key { t: number; p?: V3; r?: V3; /** Multiplier of the aligned scale. */ k?: number; ease?: string }

/** Slab poses after the aligned hero pose (world positions, Euler degrees in YXZ order). */
const SLAB_KEYS: Record<SlabId, readonly Key[]> = {
  base: [
    { t: 13, p: [4.6, 0.9, 7.5], r: [0, 78, 0] },
    { t: 40, p: [9.0, 0.5, -13], r: [-90, 0, 30], k: 1.8 },
    { t: 52, p: [3.6, 0.35, -25], r: [-90, 0, -20], k: 2.2 },
    { t: 76, p: [3.6, 0.35, -25], r: [-90, 0, -20], k: 2.2 },
    { t: 92, p: [-4.6, 0.32, -7.5], r: [-90, 0, 12], k: 2.4 },
  ],
  ribbon: [
    { t: 14, p: [3.9, 2.6, -0.8], r: [0, -46, 0] },
    { t: 28, p: [1.2, 3.4, -6.5], r: [0, -88, 4] },
    { t: 40, p: [-4.5, 6.6, -22], r: [-78, 20, 0], k: 1.3 },
    { t: 52, p: [-1.6, 5.6, -28], r: [-84, 0, 24], k: 1.3 },
    { t: 76, p: [-1.6, 5.6, -28], r: [-84, 0, 24], k: 1.3 },
    { t: 92, p: [-5.2, 2.5, -15.5], r: [0, 52, -6], k: 1.2 },
  ],
  core: [
    { t: 14, p: [6.9, 2.7, -6.2], r: [0, 50, 0] },
    { t: 28, p: [9.4, 1.6, -15.5], r: [0, -66, 0], k: 0.8 },
    { t: 40, p: [-12.5, 3.4, -22.5], r: [0, 50, 0], k: 1.5 },
    { t: 52, p: [-12.5, 3.4, -22.5], r: [0, 50, 0], k: 1.5 },
    { t: 58, p: [8.8, 3.6, -31.2], r: [0, -50, 0], k: 1.3 },
    { t: 65, p: [9.4, 8.8, -31.2], r: [18, -50, 0], k: 1.3 },
    { t: 76, p: [9.4, 8.8, -31.2], r: [18, -50, 0], k: 1.3 },
    { t: 92, p: [9.6, 1.9, -12], r: [0, -58, 0], k: 0.9 },
  ],
  peak: [
    { t: 14, r: [0, -10, 0] },
    { t: 26, p: [4.6, 5.3, -19], r: [0, -76, 0] },
    { t: 76, p: [4.6, 5.3, -19], r: [0, -76, 0] },
    { t: 92, p: [3.5, 3.5, -20.5], r: [-8, 8, 0], k: 0.85 },
  ],
};

const rad = THREE.MathUtils.degToRad;

/** Slows the camera down around each beat without ever stopping it. */
const travel = (t: number) => 0.3 * t + 0.7 * t * t * (3 - 2 * t);

export function buildJourney(rig: Rig, built: readonly BuiltSlab[], hero: HeroStage): gsap.core.Timeline {
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });

  // Camera: one playhead along the shots.
  rig.cam.u = 0;
  for (let i = 1; i < BEATS.length; i++) {
    tl.to(rig.cam, { u: i, duration: BEATS[i]! - BEATS[i - 1]!, ease: travel }, BEATS[i - 1]);
  }

  // Slabs: from the anamorphic pose through the reconfigurations of the space.
  SLABS.forEach((def, i) => {
    const node = rig.slabs[i]?.outer;
    const b = built[i];
    if (!node || !b) return;
    const aligned = alignedPose(def, b.centre, hero);
    node.position.set(aligned.p[0], aligned.p[1], aligned.p[2]);
    node.rotation.set(0, 0, 0, 'YXZ');
    node.scale.setScalar(aligned.s);
    let last = 0;
    for (const key of SLAB_KEYS[def.id]) {
      const duration = key.t - last;
      const ease = key.ease ?? 'power2.inOut';
      if (key.p) tl.to(node.position, { x: key.p[0], y: key.p[1], z: key.p[2], duration, ease }, last);
      if (key.r) tl.to(node.rotation, { x: rad(key.r[0]), y: rad(key.r[1]), z: rad(key.r[2]), duration, ease }, last);
      if (key.k !== undefined) { const s = aligned.s * key.k; tl.to(node.scale, { x: s, y: s, z: s, duration, ease }, last); }
      last = key.t;
    }
  });

  // Panels: each one arrives in its own way.
  const [p1, p2, p3, , p5] = rig.panels;
  if (p1?.reveal) tl.fromTo(p1.reveal, { value: 0 }, { value: 1, duration: 8, ease: 'power1.inOut' }, 20.5);
  if (p2?.outer) {
    // revolves into place like a pivoting door
    const yaw = rad(STAGES[1]!.r[1]);
    tl.fromTo(p2.outer.rotation, { y: yaw + rad(96) }, { y: yaw, duration: 10, ease: 'power3.out' }, 30);
    if (p2.reveal) tl.fromTo(p2.reveal, { value: 0 }, { value: 1, duration: 8, ease: 'power1.inOut' }, 32);
  }
  if (p3?.outer) {
    // stands upright, then lays itself down like a table
    const s = STAGES[2]!;
    tl.fromTo(p3.outer.rotation, { x: rad(4) }, { x: rad(s.r[0]), duration: 10, ease: 'power2.inOut' }, 42);
    tl.fromTo(p3.outer.position, { y: 3.4 }, { y: s.p[1], duration: 10, ease: 'power2.inOut' }, 42);
    if (p3.reveal) tl.fromTo(p3.reveal, { value: 0 }, { value: 1, duration: 8, ease: 'power1.inOut' }, 44);
  }
  const p4 = rig.panels[3];
  if (p4?.reveal) tl.fromTo(p4.reveal, { value: 0 }, { value: 1, duration: 7, ease: 'power1.inOut' }, 58);
  if (p5?.outer) {
    // descends from above and tilts toward the visitor
    const s = STAGES[4]!;
    tl.fromTo(p5.outer.position, { y: s.p[1] + 9 }, { y: s.p[1], duration: 11, ease: 'power3.out' }, 65);
    tl.fromTo(p5.outer.rotation, { x: rad(46) }, { x: rad(s.r[0]), duration: 11, ease: 'power3.out' }, 65);
    if (p5.reveal) tl.fromTo(p5.reveal, { value: 0 }, { value: 1, duration: 8, ease: 'power1.inOut' }, 68);
  }

  // Finale: the price appears on the floor as the camera rises.
  if (rig.floorPrice) tl.fromTo(rig.floorPrice, { opacity: 0 }, { opacity: 1, duration: 9, ease: 'power1.inOut' }, 80);

  // Pad to the full length so progress maps 1:1 to the scroll.
  tl.set({}, {}, DURATION);
  return tl;
}

/** Catmull-Rom paths through the shots (uniform parameter per beat). */
export function buildPaths(layout: Layout) {
  const shots = SHOTS[layout];
  const position = new THREE.CatmullRomCurve3(shots.map((s) => new THREE.Vector3(...s.p)), false, 'catmullrom', 0.35);
  const subject = new THREE.CatmullRomCurve3(shots.map((s) => new THREE.Vector3(...s.s)), false, 'catmullrom', 0.2);
  return { shots, position, subject };
}
