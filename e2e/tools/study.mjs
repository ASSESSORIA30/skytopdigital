// Research helper: opens a page in a real browser (software WebGL), scrolls through it with the wheel
// and saves frames at several scroll depths, plus the hosts of failed requests. Not shipped.
// Usage: node e2e/tools/study.mjs <outDir> <url> [steps=6] [wheelPerStep=1400] [width=1440] [height=900]
import { chromium } from 'playwright';
import fs from 'node:fs';
const [out, url, steps = '6', wheel = '1400', w = '1440', h = '900'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' });
const p = await ctx.newPage();
const failed = new Map();
p.on('requestfailed', (r) => { try { const host = new URL(r.url()).host; failed.set(host, (failed.get(host) ?? 0) + 1); } catch {} });
try { await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }); } catch (e) { console.log('goto', e.message.slice(0, 100)); }
await p.waitForTimeout(+(process.env.WAIT || 12000));
await p.mouse.move(+w * 0.6, +h * 0.5);
for (let i = 0; i <= +steps; i++) {
  await p.screenshot({ path: `${out}/f${i}.png` });
  await p.mouse.move(+w * (0.3 + 0.4 * ((i % 2))), +h * 0.45, { steps: 8 });
  for (let k = 0; k < 7; k++) { await p.mouse.wheel(0, +wheel / 7); await p.waitForTimeout(220); }
  await p.waitForTimeout(2200);
}
const info = await p.evaluate(() => ({ title: document.title, fonts: [...new Set([...document.querySelectorAll('h1,h2,p,a')].slice(0, 40).map((e) => getComputedStyle(e).fontFamily.split(',')[0]))], bg: getComputedStyle(document.body).backgroundColor, canvases: document.querySelectorAll('canvas').length, h: document.documentElement.scrollHeight }));
console.log(JSON.stringify(info), 'failed hosts:', JSON.stringify([...failed]));
await b.close();
