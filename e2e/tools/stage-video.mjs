// Records the home journey (close-up → symbol → recording → «Imagina la teva web» → back up) as a video.
// node e2e/tools/stage-video.mjs <outFile.mp4> <baseUrl> desktop|mobile
import { chromium, devices } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [out, base = 'http://localhost:3200/', kind = 'desktop'] = process.argv.slice(2);
const mobile = kind === 'mobile';
const size = mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 };
const dir = fs.mkdtempSync('/tmp/stagevid-');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ ...(mobile ? devices['iPhone 14'] : {}), viewport: size, deviceScaleFactor: 1, recordVideo: { dir, size } });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
const t0 = Date.now();
await p.goto(base + '?gl=force', { waitUntil: 'load' });
await p.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 60000 });
await p.waitForTimeout(3500);
const lead = (Date.now() - t0) / 1000 - 0.6; // trim the blank load
const target = await p.evaluate(() => document.querySelector('#estils').getBoundingClientRect().top + scrollY - 60);
const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
async function glide(from, to, ms) {
  const steps = Math.round(ms / 40);
  for (let i = 1; i <= steps; i++) { await p.evaluate((y) => window.scrollTo(0, y), Math.round(from + (to - from) * ease(i / steps))); await p.waitForTimeout(40); }
}
await glide(0, target, mobile ? 9000 : 10000);
await p.waitForTimeout(1600);
const mid = await p.evaluate(() => { const s = document.querySelector('section[aria-labelledby=hero-title]'); return s.offsetTop + (s.offsetHeight - innerHeight) * 0.46; });
await glide(target, mid, 3500); // back up to the symbol: same shots in reverse
await p.waitForTimeout(1200);
await ctx.close();
const raw = fs.readdirSync(dir).find((f) => f.endsWith('.webm'));
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(Math.max(0, lead)), '-i', path.join(dir, raw), '-vf', 'fps=25,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '23', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
await b.close();
console.log(out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB', errors.length ? errors.slice(0, 5) : 'no errors');
