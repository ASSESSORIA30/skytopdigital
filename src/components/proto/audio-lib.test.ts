import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { TRACKS, VARIANTS, createHoverGate, isVariant, sfxSrc } from './audio-lib';
import { CONCEPTS } from './types';

const pub = (src: string) => path.join(process.cwd(), 'public', src);

describe('prototype soundtracks', () => {
  it('has an A and a B loop for every style, with files and sane loop points', () => {
    const bpm = { flow: [118, 124], dimension: [105, 115], motion: [130, 138] } as const;
    for (const concept of CONCEPTS) {
      for (const variant of VARIANTS) {
        const t = TRACKS[concept][variant];
        expect(existsSync(pub(t.src)), t.src).toBe(true);
        expect(t.bpm).toBeGreaterThanOrEqual(bpm[concept][0]);
        expect(t.bpm).toBeLessThanOrEqual(bpm[concept][1]);
        // the loop is exactly `bars` bars of 4 beats
        expect(t.loopEnd - t.loopStart).toBeCloseTo((t.bars * 4 * 60) / t.bpm, 3);
        expect(t.loopStart).toBeGreaterThan(0);
      }
      for (const kind of ['hover', 'select'] as const) {
        const file = pub(sfxSrc(concept, kind));
        expect(existsSync(file), file).toBe(true);
        expect(statSync(file).size).toBeLessThan(200_000);
      }
    }
  });

  it('keeps the original tracks', () => {
    for (const concept of CONCEPTS) expect(existsSync(pub(`/proto/audio/${concept}.mp3`))).toBe(true);
  });

  it('validates the ?pista value', () => {
    expect(isVariant('a')).toBe(true);
    expect(isVariant('b')).toBe(true);
    expect(isVariant('c')).toBe(false);
    expect(isVariant(null)).toBe(false);
  });
});

describe('hover limiter', () => {
  it('plays a single entry at full level', () => {
    expect(createHoverGate()(0)).toBe(1);
  });

  it('drops entries closer than 90 ms and softens a fast sweep', () => {
    const gate = createHoverGate();
    expect(gate(0)).toBe(1);
    expect(gate(50)).toBe(0);
    expect(gate(150)).toBe(0.55);
    expect(gate(1000)).toBe(1);
  });

  it('allows at most six effects per second', () => {
    const gate = createHoverGate();
    const played = Array.from({ length: 10 }, (_, i) => gate(i * 100)).filter((v) => v > 0);
    expect(played).toHaveLength(6);
  });
});
