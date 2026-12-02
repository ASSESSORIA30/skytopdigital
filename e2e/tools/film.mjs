// Review helper for the prototypes: opens a page in a real browser with WebGL forced (software GL),
// scrolls through it frame by frame while moving the pointer, and writes the frames, a contact sheet
// and an mp4. Usage:
//   node e2e/tools/film.mjs <outDir> <url> [frames=12] [wheelPerFrame=450] [width=1440] [height=900] [waitMs=6000]
// Env: SETTLE=ms to wait after each scroll step (default 900). Add ?gl=force to the URL yourself.
import { chromium, devices } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [out, url, frames = '12', wheel = '450', w = '1440', h = '900', wait = '6000'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) if (/^f\d+\.png$/.test(f)) fs.rmSync(`${out}/${f}`);
const mobile = +w < 600;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext(mobile ? { ...devices['iPhone 14'], deviceScaleFactor: 1 } : { viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });
await p.goto(url, { waitUntil: 'networkidle', timeout: 120000 }).catch((e) => errors.push('goto: ' + e.message.slice(0, 120)));
await p.waitForTimeout(+wait);
const settle = +(process.env.SETTLE || 900);
for (let i = 0; i < +frames; i++) {
  if (!mobile) await p.mouse.move(+w * (0.35 + 0.3 * Math.sin(i * 1.3)), +h * (0.5 + 0.2 * Math.cos(i * 0.9)), { steps: 4 });
  await p.screenshot({ path: `${out}/f${String(i).padStart(2, '0')}.png` });
  if (mobile) await p.evaluate((d) => window.scrollBy({ top: d, behavior: 'instant' }), +wheel);
  else for (let k = 0; k < 5; k++) { await p.mouse.wheel(0, +wheel / 5); await p.waitForTimeout(60); }
  await p.waitForTimeout(settle);
}
const cols = mobile ? 6 : 3;
const rows = Math.ceil(+frames / cols);
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '2', '-i', `${out}/f%02d.png`, '-vf', `scale=${mobile ? 240 : 640}:-1,tile=${cols}x${rows}:padding=6:color=white`, '-frames:v', '1', `${out}/sheet.png`]);
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', '3', '-i', `${out}/f%02d.png`, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', `${out}/film.mp4`]);
const doc = await p.evaluate(() => ({ h: document.documentElement.scrollHeight, overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth }));
console.log(JSON.stringify(doc), errors.slice(0, 8).join('\n') || 'no errors');
await b.close();
