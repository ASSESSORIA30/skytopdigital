import { gsap } from './setup';

/** Axis pair: [width 62–125, weight 100–900]. */
export type Axes = readonly [number, number];

export function parseAxes(value: string | undefined, fallback: Axes): Axes {
  if (!value) return fallback;
  const [w, g] = value.split(',').map(Number);
  return [Number.isFinite(w) ? (w as number) : fallback[0], Number.isFinite(g) ? (g as number) : fallback[1]];
}

interface LensChar {
  el: HTMLElement;
  cx: number;
  cy: number;
  rest: Axes;
  peak: Axes;
  t: number;
  applied: number;
}

export interface Lens {
  /** Registers the characters of one fragment with its rest/peak axes. */
  add(chars: HTMLElement[], rest: Axes, peak: Axes): void;
  clear(): void;
  /** Reads character centres. Call at rest (after layout changes), never per frame. */
  measure(): void;
  /** Pointer position in viewport px. `y = null` ignores the vertical distance. */
  point(x: number, y: number | null): void;
  /** 0 = letters at rest, 1 = full effect under the pointer. */
  power(value: number): void;
  kill(): void;
}

/**
 * "Breathing" variable type: every character morphs from its rest axes to its peak axes depending on
 * its distance to the pointer. Values are smoothed on the GSAP ticker and written as the registered
 * custom properties --wdth / --wght, so one style write per changed character and no tween churn.
 */
export function createLens(radiusX: number, radiusY: number): Lens {
  let chars: LensChar[] = [];
  let px = -1e6;
  let py: number | null = null;
  let target = 0;
  let amount = 0;
  let running = false;
  const lerp = gsap.utils.interpolate;

  const tick = () => {
    amount += (target - amount) * 0.1;
    let alive = target > 0 || amount > 0.004;
    for (const c of chars) {
      const dx = (px - c.cx) / radiusX;
      let w = Math.exp(-dx * dx);
      if (py !== null) {
        const dy = (py - c.cy) / radiusY;
        w *= Math.exp(-dy * dy);
      }
      c.t += (w * amount - c.t) * 0.14;
      if (c.t < 0.004) {
        if (c.applied !== 0) {
          c.el.style.removeProperty('--wdth');
          c.el.style.removeProperty('--wght');
          c.applied = 0;
        }
        continue;
      }
      alive = true;
      if (Math.abs(c.t - c.applied) > 0.006) {
        c.el.style.setProperty('--wdth', lerp(c.rest[0], c.peak[0], c.t).toFixed(1));
        c.el.style.setProperty('--wght', lerp(c.rest[1], c.peak[1], c.t).toFixed(0));
        c.applied = c.t;
      }
    }
    if (!alive) {
      running = false;
      gsap.ticker.remove(tick);
    }
  };
  const wake = () => {
    if (running) return;
    running = true;
    gsap.ticker.add(tick);
  };

  return {
    add(list, rest, peak) {
      for (const el of list) chars.push({ el, cx: 0, cy: 0, rest, peak, t: 0, applied: 0 });
    },
    clear() {
      for (const c of chars) {
        c.el.style.removeProperty('--wdth');
        c.el.style.removeProperty('--wght');
      }
      chars = [];
    },
    measure() {
      // One batched read pass.
      const rects = chars.map((c) => c.el.getBoundingClientRect());
      chars.forEach((c, i) => {
        const r = rects[i]!;
        c.cx = r.left + r.width / 2;
        c.cy = r.top + r.height / 2;
      });
    },
    point(x, y) {
      px = x;
      py = y;
      if (target > 0) wake();
    },
    power(value) {
      target = value;
      wake();
    },
    kill() {
      gsap.ticker.remove(tick);
      running = false;
      this.clear();
    },
  };
}

/** Only one video plays at a time across the prototype. */
let current: HTMLVideoElement | null = null;
export function playOnly(video: HTMLVideoElement | null | undefined) {
  if (!video) return;
  if (current && current !== video) current.pause();
  current = video;
  void video.play().catch(() => undefined);
}
export function stopVideo(video: HTMLVideoElement | null | undefined) {
  if (!video) return;
  video.pause();
  if (current === video) current = null;
}

/** Data saver / slow connection: keep posters, never fetch video. */
export function allowsVideo() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !(c?.saveData || (c?.effectiveType && /(^|-)2g|3g/.test(c.effectiveType)));
}
