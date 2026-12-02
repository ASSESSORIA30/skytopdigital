// Renders the hero glass scene to static posters (desktop + mobile). Not shipped.
import { chromium } from 'playwright';
const [base, outDir] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [w, h, q, name] of [[1920, 1080, 'high', 'hero-glass'], [800, 1200, 'low', 'hero-glass-mobile']]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await p.goto(`${base}/zz-scene?q=${q}`, { waitUntil: 'networkidle', timeout: 120000 });
  await p.waitForTimeout(25000);
  await p.screenshot({ path: `${outDir}/${name}.png` });
  await p.close();
}
await b.close();
