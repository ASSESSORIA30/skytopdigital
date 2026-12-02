// node shots.mjs <outDir> <url> <w> <h> '<json steps>'   step: {n, y?, mx?, my?, wait?, key?, reduced?}
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
const [out, url, w = '1440', h = '900', stepsJson = '[]'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const mobile = +w < 600;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext(mobile ? { ...devices['iPhone 14'], viewport: { width: +w, height: +h }, deviceScaleFactor: 1, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' } : { viewport: { width: +w, height: +h }, deviceScaleFactor: 1, reducedMotion: process.env.REDUCED ? 'reduce' : 'no-preference' });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });
await p.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
await p.waitForTimeout(+(process.env.WAIT || 5500));
for (const s of JSON.parse(stepsJson)) {
  if (s.y !== undefined) await p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), s.y);
  if (s.mx !== undefined && !mobile) await p.mouse.move(s.mx, s.my, { steps: s.steps ?? 6 });
  if (s.key) await p.keyboard.press(s.key);
  await p.waitForTimeout(s.wait ?? 900);
  if (s.n) await p.screenshot({ path: `${out}/${s.n}.png`, fullPage: Boolean(s.full) });
}
const doc = await p.evaluate(() => ({ y: scrollY, h: document.documentElement.scrollHeight, overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
console.log(JSON.stringify(doc), errors.slice(0, 8).join('\n') || 'no errors');
await b.close();
