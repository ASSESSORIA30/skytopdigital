// Review tool: renders the home stage frozen at given progress values (software WebGL).
// node e2e/tools/stage-shots.mjs <outDir> <baseUrl> <w> <h> p1 p2 ...
import { chromium, devices } from 'playwright';
const [out, base, w, h, ...ps] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = Number(w) < 600 ? await b.newContext({ ...devices['iPhone 14'], viewport: { width: Number(w), height: Number(h) } }) : await b.newContext({ viewport: { width: Number(w), height: Number(h) } });
const page = await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
for (const p of ps) {
  await page.goto(`${base}${base.includes('?') ? '&' : '?'}gl=force&p=${p}`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(Number(process.env.WAIT ?? 5000));
  await page.screenshot({ path: `${out}/p${p}.png` });
}
console.log('errors:', errs.slice(0, 5));
await b.close();
