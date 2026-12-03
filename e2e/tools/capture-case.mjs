// Captures the CURRENT public website of a portfolio case, as it is today: desktop and mobile covers,
// a few section screenshots for the gallery, and two short scroll recordings (desktop and mobile)
// that show the journey and its transitions. Output goes to media-src/<slug>/ (git-ignored); then
// `npm run media:build -- <slug>` produces the optimised public files.
// Review the output for personal or confidential data before publishing.
// Usage: node e2e/tools/capture-case.mjs <slug> <url> [sectionHeading...]
import { chromium, devices } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [slug, url, ...sections] = process.argv.slice(2);
const dir = `media-src/${slug}`;
fs.mkdirSync(`${dir}/gallery`, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const LOAD = 12000; // the site paints its 3D hero after a few seconds in software GL
const ONLY = process.env.ONLY; // "desktop" | "mobile" to redo one half

async function record(name, contextOpts, size, plan) {
  const t0 = Date.now();
  const ctx = await b.newContext({ ...contextOpts, recordVideo: { dir, size } });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load', timeout: 90000 });
  await p.waitForTimeout(LOAD);
  const start = Date.now();
  await plan(p);
  const v = p.video();
  await ctx.close();
  const raw = await v.path();
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', ((start - t0) / 1000 - 0.3).toFixed(2), '-i', raw, '-t', '29', '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-pix_fmt', 'yuv420p', `${dir}/${name}.mp4`]);
  fs.rmSync(raw);
}

/** Smooth wheel scroll of `px` pixels in `ms` (the site's own smooth scrolling does the rest). */
async function glide(p, px, ms, mouse = true) {
  const steps = Math.round(ms / 50);
  for (let i = 0; i < steps; i++) {
    if (mouse) await p.mouse.wheel(0, px / steps);
    else await p.evaluate((d) => window.scrollBy(0, d), px / steps);
    await p.waitForTimeout(50);
  }
}

// Desktop: cover, sections, recording.
if (ONLY !== 'mobile') {
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, locale: 'ca-ES' });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load', timeout: 90000 });
  await p.waitForTimeout(LOAD);
  await p.screenshot({ path: `${dir}/cover.png` });
  for (const [i, text] of sections.entries()) {
    const y = await p.evaluate((t) => {
      const h = [...document.querySelectorAll('h1,h2')].find((el) => el.innerText.replace(/\s+/g, ' ').trim().startsWith(t) && el.getBoundingClientRect().height > 0);
      return h ? h.getBoundingClientRect().top + window.scrollY : null;
    }, text);
    if (y === null) { console.log('section not found:', text); continue; }
    const cur = await p.evaluate(() => window.scrollY);
    await glide(p, y - cur - 140, 2500);
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `${dir}/gallery/${String(i + 1).padStart(2, '0')}.png` });
  }
  await ctx.close();
}
if (ONLY !== 'mobile') await record('desktop', { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'ca-ES' }, { width: 1440, height: 900 }, async (p) => {
  await p.mouse.move(720, 450);
  await glide(p, 3800, 11000);
  await p.waitForTimeout(800);
  await glide(p, 4200, 9000);
  await p.waitForTimeout(800);
  await glide(p, 2600, 5000);
  await p.waitForTimeout(1200);
});

// Mobile: cover and recording.
if (ONLY !== 'desktop') {
  const ctx = await b.newContext({ ...devices['iPhone 14'], locale: 'ca-ES' });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load', timeout: 90000 });
  await p.waitForTimeout(LOAD);
  await p.screenshot({ path: `${dir}/mobile-cover.png` });
  await ctx.close();
}
// iPhone 14 in Playwright is 390×664 CSS px of page (the rest is browser UI).
if (ONLY !== 'desktop') await record('mobile', { ...devices['iPhone 14'], deviceScaleFactor: 2, locale: 'ca-ES' }, devices['iPhone 14'].viewport, async (p) => {
  await glide(p, 3000, 9000, false);
  await p.waitForTimeout(800);
  await glide(p, 4000, 10000, false);
  await p.waitForTimeout(800);
  await glide(p, 2400, 6000, false);
  await p.waitForTimeout(1200);
});
await b.close();
console.log(fs.readdirSync(dir, { recursive: true }).join('\n'));
