/**
 * The camera journey of the home stage, as data. Everything is a pure function of the scroll
 * progress p (0..1), so the shot is the same going forwards or backwards.
 *
 *   0.00  close-up: the light runs along the cut edge of the peak
 *   0.22  three-quarter view: the pieces are separate volumes at different depths
 *   0.46  axis view: the volumes line up into the SkyTop symbol (held until 0.54)
 *   0.82  the camera flies through the symbol and opens onto the real project recording
 */

export type Layout = 'wide' | 'tall';
export type V3 = readonly [number, number, number];

export interface StageState {
  /** Scroll progress through the stage, 0..1. */
  p: number;
  /** Pointer, -1..1 (0 on touch screens). */
  px: number;
  py: number;
  /** Clock time (s) when the scene was born: the light sweep on arrival starts there. */
  born: number;
}

/** Distance of the axis camera. Pieces at depth z are scaled by (D - z) / D to line up from it. */
export const D = 12;

type PathKey = 'peak' | 'ribbon' | 'core' | 'base';
export interface Piece { path: PathKey; z: number; depth: number; bevel: number; tint: string; deep: string; absorb: number; iri: number; radius: number }

// Colours follow the logo: cyan peak, pearl ribbon, electric core, deep blue base.
export const PIECES: readonly Piece[] = [
  { path: 'peak', z: -3, depth: 70, bevel: 12, tint: '#c4ecff', deep: '#0a64d7', absorb: 0.6, iri: 0.16, radius: 0 },
  { path: 'core', z: -1.2, depth: 54, bevel: 10, tint: '#86dcff', deep: '#0750c8', absorb: 0.72, iri: 0.1, radius: 0 },
  { path: 'base', z: 0.6, depth: 76, bevel: 12, tint: '#5aa8ff', deep: '#092c69', absorb: 0.86, iri: 0.06, radius: 0 },
  { path: 'ribbon', z: 1.7, depth: 36, bevel: 8, tint: '#ffffff', deep: '#8cc8ff', absorb: 0.32, iri: 0.14, radius: 0 },
];

interface Key { t: number; pos: V3; target: V3; fov: number; shift: readonly [number, number]; roll: number; parallax: number }

const AXIS: V3 = [0, 0, D];

const KEYS: Record<Layout, readonly Key[]> = {
  wide: [
    { t: 0, pos: [-1.2, 3.05, 0.05], target: [0.55, 1.95, -3.05], fov: 34, shift: [0.5, 0.34], roll: -0.06, parallax: 1 },
    { t: 0.22, pos: [-7.4, 3.6, 5.6], target: [0.3, 0.05, -0.9], fov: 32, shift: [0.12, 0], roll: 0.03, parallax: 0.6 },
    { t: 0.46, pos: AXIS, target: [0, 0, 0], fov: 32, shift: [0, -0.02], roll: 0, parallax: 0 },
    { t: 0.54, pos: AXIS, target: [0, 0, 0], fov: 32, shift: [0, -0.02], roll: 0, parallax: 0 },
    { t: 0.82, pos: [0.12, -0.12, -5.5], target: [0.12, -0.12, -30], fov: 44, shift: [0, 0], roll: 0, parallax: 0 },
    { t: 1, pos: [0.12, -0.12, -7], target: [0.12, -0.12, -30], fov: 44, shift: [0, 0], roll: 0, parallax: 0 },
  ],
  tall: [
    { t: 0, pos: [-1.95, 3.7, 1.5], target: [0.5, 1.85, -3.05], fov: 42, shift: [0.16, 0.54], roll: -0.05, parallax: 0 },
    { t: 0.22, pos: [-8.2, 4.4, 7], target: [0.2, 0.1, -0.9], fov: 46, shift: [0, 0.2], roll: 0.03, parallax: 0 },
    { t: 0.46, pos: AXIS, target: [0, 0, 0], fov: 54, shift: [0, 0.18], roll: 0, parallax: 0 },
    { t: 0.54, pos: AXIS, target: [0, 0, 0], fov: 54, shift: [0, 0.18], roll: 0, parallax: 0 },
    { t: 0.82, pos: [0.12, -0.12, -5.5], target: [0.12, -0.12, -30], fov: 60, shift: [0, 0], roll: 0, parallax: 0 },
    { t: 1, pos: [0.12, -0.12, -7], target: [0.12, -0.12, -30], fov: 60, shift: [0, 0], roll: 0, parallax: 0 },
  ],
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Slow in and out of every key without ever stopping between them. */
const travel = (u: number) => 0.25 * u + 0.75 * u * u * (3 - 2 * u);

/** Catmull-Rom through four points (uniform), per component. */
function cr(a: V3, b: V3, c: V3, d: V3, u: number): [number, number, number] {
  const u2 = u * u, u3 = u2 * u;
  const f = (p0: number, p1: number, p2: number, p3: number) =>
    0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
  return [f(a[0], b[0], c[0], d[0]), f(a[1], b[1], c[1], d[1]), f(a[2], b[2], c[2], d[2])];
}

export interface Shot { pos: [number, number, number]; target: [number, number, number]; fov: number; shift: [number, number]; roll: number; parallax: number }

export function cameraAt(progress: number, layout: Layout): Shot {
  const keys = KEYS[layout];
  const p = clamp01(progress);
  let i = 0;
  while (i < keys.length - 2 && p > keys[i + 1]!.t) i++;
  const k0 = keys[Math.max(0, i - 1)]!, k1 = keys[i]!, k2 = keys[i + 1]!, k3 = keys[Math.min(keys.length - 1, i + 2)]!;
  const u = travel(clamp01((p - k1.t) / Math.max(1e-6, k2.t - k1.t)));
  return {
    pos: cr(k0.pos, k1.pos, k2.pos, k3.pos, u),
    target: cr(k0.target, k1.target, k2.target, k3.target, u),
    fov: lerp(k1.fov, k2.fov, u),
    shift: [lerp(k1.shift[0], k2.shift[0], u), lerp(k1.shift[1], k2.shift[1], u)],
    roll: lerp(k1.roll, k2.roll, u),
    parallax: lerp(k1.parallax, k2.parallax, u),
  };
}

/** DOM choreography derived from the same progress (eased values, 0..1). */
export function domAt(progress: number) {
  const p = clamp01(progress);
  const range = (a: number, b: number) => clamp01((p - a) / (b - a));
  const ease = (u: number) => 1 - Math.pow(1 - u, 3);
  const inOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  return {
    /** Hero copy leaves. */
    hero: ease(range(0.04, 0.24)),
    /** The real recording opens with the fly-through. */
    open: inOut(range(0.56, 0.84)),
    /** Project caption. */
    caption: ease(range(0.8, 0.92)),
    /** Static art (no WebGL): close-up → whole symbol. */
    art: inOut(range(0.06, 0.46)),
  };
}


/** Entrance: exactly the original four glass volumes aligned on the old axis camera.
 * First the mark opens, then the viewer travels through the separated pieces.
 * All transforms are deterministic functions of the scroll, including reverse scroll.
 */
export function entranceCameraAt(progress: number, aspect: number): Shot {
  const p = clamp01(progress);
  const orbit = travel(clamp01(p / .48));
  const approach = travel(clamp01((p - .55) / .45));
  const reveal = Math.sin(orbit * Math.PI / 2) * (1 - approach);
  const z = D + 3.8 * orbit - 24 * approach;
  // Pull away and orbit at first so the sidewalls and all four pieces stay in shot.
  const fraction = Math.max(.18, Math.min(.50, aspect * .72));
  const initialFov = 2 * Math.atan(3.5 / (2 * D * fraction)) * 180 / Math.PI;
  return {
    pos: [-4.6 * reveal, 2.6 * reveal, z],
    target: [.20 * reveal, -.12 * reveal, Math.min(0, z - 8)],
    fov: lerp(initialFov, Math.max(initialFov, 49), approach),
    shift: [0, 0], roll: .075 * reveal, parallax: 0,
  };
}
