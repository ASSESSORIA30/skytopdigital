#!/usr/bin/env node
/*
 * Renders the prototype soundtracks and interaction effects defined in scripts/audio/synth.js.
 *
 *   node scripts/audio/render.mjs            # every track and effect
 *   node scripts/audio/render.mjs flow-a     # only the ids given
 *
 * Output
 *   public/proto/audio/<style>-<a|b>.mp3     music, 16-bar loop with 0.25 s of context on each side
 *   public/proto/audio/sfx/<style>-<hover|select>.wav
 *   src/components/proto/audio-tracks.json   loop points (seconds) for the player
 *
 * Levels: each track gets one static gain (never a dynamic normaliser, which would break the loop
 * seam) to sit at about -15 LUFS with the true peak under -1 dBTP. The original tracks
 * (flow.mp3, dimension.mp3, motion.mp3) are not touched.
 */
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(root, 'public/proto/audio');
const SFX_OUT = path.join(OUT, 'sfx');
const MANIFEST = path.join(root, 'src/components/proto/audio-tracks.json');
const TARGET_LUFS = -15;
const MAX_TP = -1;
const work = mkdtempSync(path.join(tmpdir(), 'skytop-audio-'));
mkdirSync(SFX_OUT, { recursive: true });

function wav(file, b64, channels, rate) {
  const pcm = Buffer.from(b64, 'base64');
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(channels, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * channels * 2, 28);
  h.writeUInt16LE(channels * 2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40);
  writeFileSync(file, Buffer.concat([h, pcm]));
}

function ebur(file) {
  const res = (() => {
    try {
      return execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i "${file}" -af ebur128=peak=true -f null - 2>&1`], { encoding: 'utf8' });
    } catch (e) {
      return String(e.stdout);
    }
  })();
  const summary = res.slice(res.lastIndexOf('Summary:'));
  const I = Number(/I:\s+(-?[\d.]+) LUFS/.exec(summary)?.[1]);
  const TP = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(summary)?.[1]);
  return { I, TP };
}

const only = process.argv.slice(2);
const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('about:blank');
await page.addScriptTag({ path: path.join(root, 'scripts/audio/synth.js') });
const trackIds = await page.evaluate(() => window.trackIds);
const sfxIds = await page.evaluate(() => window.sfxIds);

for (const id of trackIds.filter((t) => !only.length || only.includes(t))) {
  const t0 = Date.now();
  const res = await page.evaluate((x) => window.renderTrack(x), id);
  const raw = path.join(work, `${id}.wav`);
  wav(raw, res.data, 2, res.sampleRate);
  const { I, TP } = ebur(raw);
  let gain = TARGET_LUFS - I;
  if (TP + gain > MAX_TP) gain = MAX_TP - TP;
  const mp3 = path.join(OUT, `${id}.mp3`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', raw, '-af', `volume=${gain.toFixed(2)}dB`, '-c:a', 'libmp3lame', '-b:a', '128k', '-ar', '44100', mp3]);
  const after = ebur(mp3);
  const [style, variant] = id.split('-');
  manifest[style] ??= {};
  manifest[style][variant] = {
    src: `/proto/audio/${id}.mp3`,
    bpm: res.bpm,
    bars: res.bars,
    // where the 16-bar cycle starts and ends inside the file
    loopStart: +(res.padSamples / res.sampleRate).toFixed(6),
    loopEnd: +((res.padSamples + res.cycleSamples) / res.sampleRate).toFixed(6),
  };
  console.log(`${id}: ${res.bpm} BPM, ${(res.cycleSamples / res.sampleRate).toFixed(2)} s loop, ${I.toFixed(1)} → ${after.I.toFixed(1)} LUFS, peak ${after.TP.toFixed(1)} dBFS (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}

for (const id of sfxIds.filter((t) => !only.length || only.includes(t))) {
  const res = await page.evaluate((x) => window.renderSfx(x), id);
  wav(path.join(SFX_OUT, `${id}.wav`), res.data, 1, res.sampleRate);
  console.log(`${id}: ${(res.samples / res.sampleRate * 1000).toFixed(0)} ms`);
}

await browser.close();
writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
