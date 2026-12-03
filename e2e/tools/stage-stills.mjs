// Renders the stills of the home stage from the real scene (same shader and camera):
// the first paint and the no-WebGL / reduced-motion version use them.
// node e2e/tools/stage-stills.mjs <baseUrl>   → public/home/stage-{close,whole}-{wide,tall}.webp
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const base = process.argv[2] ?? 'http://localhost:3100/';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const shots = [
  { name: 'wide', viewport: { width: 1600, height: 1000 }, scale: 1 },
  { name: 'tall', viewport: { width: 390, height: 844 }, scale: 2 },
];
for (const s of shots) {
  const page = await b.newPage({ viewport: s.viewport, deviceScaleFactor: s.scale });
  for (const [label, p] of [['close', 0], ['whole', 0.46]]) {
    await page.goto(`${base}?gl=force&p=${p}`, { waitUntil: 'load' });
    await page.waitForSelector('canvas', { timeout: 60000 });
    await page.waitForTimeout(5000);
    const data = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
    const png = `/tmp/stage-${label}-${s.name}.png`;
    fs.writeFileSync(png, Buffer.from(data.split(',')[1], 'base64'));
    const w = s.name === 'wide' ? 1600 : 780;
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', png, '-vf', `scale=${w}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '80', '-pix_fmt', 'yuva420p', `public/home/stage-${label}-${s.name}.webp`]);
    fs.rmSync(png);
  }
  await page.close();
}
await b.close();
console.log(fs.readdirSync('public/home').map((f) => `${f} ${(fs.statSync('public/home/' + f).size / 1024).toFixed(0)} KB`).join('\n'));
