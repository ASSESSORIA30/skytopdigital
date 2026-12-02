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

const at = (i: number): V3 => STAGES[i]!.p;

const WIDE: readonly Shot[] = [
  // arrival: the slabs read as the symbol
  { p: HERO.wide.cam, s: [0, 2.35, 0], n: [0, 0] },
  // manifesto: close to the pearl ribbon, the cyan glass and the first monolith behind it
  { p: [2.2, 2.2, 5.5], s: [3.9, 2.6, -0.8], n: [0.62, 0.05] },
  { p: [3.5, 2.5, -12], s: at(0), n: [0.43, 0.04] },
  { p: [1.5, 1.5, -16], s: at(1), n: [-0.45, 0] },
  { p: [-6.5, 5.6, -21.5], s: at(2), n: [0.36, -0.06] },
  { p: [7, 2.6, -22.5], s: at(3), n: [-0.42, 0] },
  { p: [4.5, 4.5, -24], s: at(4), n: [0.4, 0.04] },
  // finale: a crane pull-back over the whole room, down onto the price
  { p: [-6, 13, 37], s: [-6, 0, 16], n: [-0.12, -0.12] },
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
    { t: 48, p: [2.4, 0.35, -27.5], r: [-90, 0, -20], k: 2.2 },
    { t: 76, p: [2.4, 0.35, -27.5], r: [-90, 0, -20], k: 2.2 },
    { t: 91, p: [-12, 0.3, 22.5], r: [-90, 0, 10], k: 2, ease: 'power3.inOut' },
  ],
  ribbon: [
    { t: 14, p: [3.9, 2.6, -0.8], r: [0, -46, 0] },
    { t: 23, p: [6.6, 3.2, -2], r: [0, -82, 0] },
    { t: 48, p: [4, 0.3, -35], r: [-90, 0, 30], k: 1.3 },
    { t: 76, p: [4, 0.3, -35], r: [-90, 0, 30], k: 1.3 },
    { t: 91, p: [-0.5, 1.5, 16], r: [-62, -20, 0], k: 1.1, ease: 'power3.inOut' },
  ],
  core: [
    { t: 14, p: [6.9, 2.7, -6.2], r: [0, 50, 0] },
    { t: 28, p: [8.4, 2.4, -8.5], r: [0, 84, 0] },
    { t: 40, p: [-17, 3.6, -24.5], r: [0, 62, 0], k: 1.6 },
    { t: 52, p: [-17, 3.6, -24.5], r: [0, 62, 0], k: 1.6 },
    { t: 58, p: [12.2, 3.6, -25.6], r: [0, -59, 0], k: 1.3 },
    { t: 65, p: [12.6, 9.6, -25.9], r: [16, -59, 0], k: 1.3 },
    { t: 76, p: [12.6, 9.6, -25.9], r: [16, -59, 0], k: 1.3 },
    { t: 91, p: [-18, 1.8, 15], r: [0, 50, 0], k: 0.9, ease: 'power3.inOut' },
  ],
  peak: [
    { t: 14, r: [0, -6, 0] },
    { t: 19 },
    // the gate: hinged on its right edge, it swings away and unveils the first project
    { t: 28, p: [10.4, 5.3, -19.2], r: [0, 76, 0] },
    { t: 40, p: [10.4, 5.3, -19.2], r: [0, 76, 0] },
    // then it leaves for the horizon and waits there as a backdrop for the fifth
    { t: 62, p: [0, 6, -58], r: [0, 4, 0], k: 1.6 },
    { t: 76, p: [0, 6, -58], r: [0, 4, 0], k: 1.6 },
    { t: 91, p: [5.5, 3.3, 3.5], r: [0, -14, 0], k: 0.75, ease: 'power3.inOut' },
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

  // Panels wait below the floor (or far above) and each one arrives in its own way.
  const rise = (index: number, at: number, duration: number, depth: number, ease = 'power3.out') => {
    const node = rig.panels[index]?.outer;
    const stage = STAGES[index];
    if (!node || !stage) return;
    tl.fromTo(node.position, { y: stage.p[1] - depth }, { y: stage.p[1], duration, ease }, at);
  };
  const wipe = (index: number, at: number) => {
    const reveal = rig.panels[index]?.reveal;
    if (reveal) tl.fromTo(reveal, { value: 0 }, { value: 1, duration: 8, ease: 'power1.inOut' }, at);
  };
  // 01 — a monolith rising behind the cyan glass, unveiled when the glass swings open
  rise(0, 9, 12, 8);
  wipe(0, 20);
  // 02 — rises while pivoting like a revolving door
  rise(1, 26, 12, 8);
  const p2 = rig.panels[1]?.outer;
  if (p2) tl.fromTo(p2.rotation, { y: rad(STAGES[1]!.r[1] + 110) }, { y: rad(STAGES[1]!.r[1]), duration: 13, ease: 'power3.out' }, 27);
  wipe(1, 31);
  // 03 — rises upright, then lays itself down like a table
  const p3 = rig.panels[2]?.outer;
  if (p3) {
    const stage = STAGES[2]!;
    tl.fromTo(p3.position, { y: -4 }, { y: 3.3, duration: 7, ease: 'power2.out' }, 36);
    tl.fromTo(p3.rotation, { x: rad(2) }, { x: rad(2), duration: 7 }, 36);
    tl.to(p3.position, { y: stage.p[1], duration: 8, ease: 'power2.inOut' }, 43);
    tl.to(p3.rotation, { x: rad(stage.r[0]), duration: 8, ease: 'power2.inOut' }, 43);
  }
  wipe(2, 44);
  // 04 — stands behind the blue slab, which lifts like a sluice gate
  rise(3, 46, 11, 8);
  wipe(3, 58);
  // 05 — descends from the sky and tilts toward the visitor
  const p5 = rig.panels[4]?.outer;
  if (p5) {
    const stage = STAGES[4]!;
    tl.fromTo(p5.position, { y: stage.p[1] + 36 }, { y: stage.p[1], duration: 13, ease: 'power3.out' }, 63);
    tl.fromTo(p5.rotation, { x: rad(50) }, { x: rad(stage.r[0]), duration: 13, ease: 'power3.out' }, 63);
  }
  wipe(4, 68);

  // Finale: the price appears on the floor as the camera rises.
  if (rig.floorPrice) tl.fromTo(rig.floorPrice, { opacity: 0 }, { opacity: 1, duration: 8, ease: 'power1.inOut' }, 82);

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
