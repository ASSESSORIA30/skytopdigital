import tracks from './audio-tracks.json';
import type { Concept } from './types';

/**
 * Shared Web Audio helpers for the prototype soundtracks: the A/B candidate tracks (loop points
 * come from scripts/audio/render.mjs) and the short interaction effects per style.
 */
export const VARIANTS = ['a', 'b'] as const;
export type Variant = (typeof VARIANTS)[number];
export type SfxKind = 'hover' | 'select';

export interface TrackInfo { src: string; bpm: number; bars: number; loopStart: number; loopEnd: number }

export const TRACKS = tracks as Record<Concept, Record<Variant, TrackInfo>>;

export const sfxSrc = (concept: Concept, kind: SfxKind) => `/proto/audio/sfx/${concept}-${kind}.wav`;

/** Mix: effects sit on their own bus, under the music's level, so they read without covering it. */
export const MIX = { music: 0.9, sfx: 0.5, hover: 0.55, select: 0.9 } as const;

export const FADE = 0.75;

const cache = new WeakMap<BaseAudioContext, Map<string, Promise<AudioBuffer>>>();

/** Fetches and decodes a file once per audio context. */
export function loadBuffer(ctx: BaseAudioContext, src: string, signal?: AbortSignal): Promise<AudioBuffer> {
  let map = cache.get(ctx);
  if (!map) cache.set(ctx, (map = new Map()));
  let job = map.get(src);
  if (!job) {
    job = fetch(src, { signal })
      .then((r) => {
        if (!r.ok) throw new Error(`Unable to load ${src}`);
        return r.arrayBuffer();
      })
      .then((data) => ctx.decodeAudioData(data));
    job.catch(() => map.delete(src));
    map.set(src, job);
  }
  return job;
}

export interface Playing { source: AudioBufferSourceNode; gain: GainNode; started: number }

/** Starts a track on its 16-bar loop (bar 1 first), fading in. `from` (seconds into the loop) is optional. */
export function startLoop(ctx: BaseAudioContext, buffer: AudioBuffer, info: TrackInfo, destination: AudioNode, from = 0): Playing {
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = info.loopStart;
  source.loopEnd = Math.min(info.loopEnd, buffer.duration);
  source.connect(gain).connect(destination);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(1, now + FADE);
  source.start(now, info.loopStart + from);
  return { source, gain, started: now };
}

export function stopLoop(track: Playing, ctx: BaseAudioContext, fade = FADE) {
  const now = ctx.currentTime;
  const { gain, source } = track;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(Math.min(1, (now - track.started) / FADE), now);
  gain.gain.linearRampToValueAtTime(0, now + fade);
  source.stop(now + fade + 0.02);
}

export function playOnce(ctx: BaseAudioContext, buffer: AudioBuffer, destination: AudioNode, level: number) {
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  gain.gain.value = level;
  source.buffer = buffer;
  source.connect(gain).connect(destination);
  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };
  source.start();
}

/**
 * Hover limiter: an effect only on entering a card, at most one every 90 ms and six per second;
 * when the pointer sweeps across several cards the level drops so a fast pass is a light ripple.
 */
export function createHoverGate() {
  const recent: number[] = [];
  return (now: number): number => {
    while (recent.length && now - recent[0]! > 1000) recent.shift();
    const last = recent.at(-1);
    if (last !== undefined && now - last < 90) return 0;
    if (recent.length >= 6) return 0;
    recent.push(now);
    return last !== undefined && now - last < 260 ? 0.55 : 1;
  };
}

export function isVariant(value: unknown): value is Variant {
  return value === 'a' || value === 'b';
}
