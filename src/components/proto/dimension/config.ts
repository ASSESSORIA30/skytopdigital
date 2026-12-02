/**
 * DIMENSION — shared numbers for the DOM layer and the 3D layer.
 * The journey is one normalised progress (0..1). The 3D timeline lasts DURATION "seconds", so beat
 * times read as percentages of the scroll.
 */
export type V3 = readonly [number, number, number];
export type Layout = 'wide' | 'tall';
export type Quality = 'high' | 'low';

export const DURATION = 100;

/** Timeline time of every camera beat: hero, manifesto, five projects, finale. */
export const BEATS = [0, 14, 28, 40, 52, 64, 76, 92] as const;

/** Progress windows in which each DOM chapter is on stage (same order as BEATS). */
export const CHAPTER_RANGES: readonly (readonly [number, number])[] = [
  [-1, 0.055],
  [0.085, 0.2],
  [0.225, 0.335],
  [0.345, 0.455],
  [0.465, 0.575],
  [0.585, 0.695],
  [0.705, 0.815],
  [0.865, 2],
];

export function chapterAt(progress: number): number {
  for (let i = 0; i < CHAPTER_RANGES.length; i++) {
    const r = CHAPTER_RANGES[i]!;
    if (progress >= r[0] && progress < r[1]) return i;
  }
  return -1;
}

/** Scroll progress at which a chapter is comfortably on stage (used for keyboard focus and the rail). */
export function chapterAnchor(index: number): number {
  if (index <= 0) return 0;
  if (index >= BEATS.length - 1) return 1;
  return BEATS[index]! / DURATION;
}

/** Mutable state shared between the DOM layer (writer) and the canvas (reader). Never triggers renders. */
export interface JourneyState {
  /** Scrubbed, smoothed scroll progress 0..1. */
  progress: number;
  /** Index of the chapter on stage, -1 while travelling between two. */
  active: number;
  /** Pointer in -1..1 (x right, y up). */
  px: number;
  py: number;
  /** Set by the canvas: asks for one more frame when the loop is on demand. */
  invalidate: (() => void) | null;
}

export const createJourney = (): JourneyState => ({ progress: 0, active: 0, px: 0, py: 0, invalidate: null });

/** Hero staging per layout: the viewpoint from which the scattered slabs read as the SkyTop symbol. */
export interface HeroStage {
  cam: V3;
  /** Centre of the virtual (flat) symbol the slabs project onto. */
  logo: V3;
  /** Height of the virtual symbol in world units. */
  logoH: number;
  fov: number;
}

export const HERO: Record<Layout, HeroStage> = {
  wide: { cam: [0, 1.9, 14], logo: [3.25, 2.9, 0], logoH: 4.3, fov: 32 },
  tall: { cam: [0, 1.9, 16], logo: [0, 4.5, 0], logoH: 4.4, fov: 50 },
};
