// Usage: node scripts/shot.cjs <url> <out.png> [width] [height] [fullPage] [scrollY] [reducedMotion]
const { chromium } = require('playwright');
(async () => {
  const [, , url, out, w = '1440', h = '900', full = '0', scrollY = '0', rm = '0'] = process.argv;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, reducedMotion: rm === '1' ? 'reduce' : 'no-preference' });
  const errors = [];
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 });
  await p.waitForTimeout(+(process.env.WAIT || 3500));
  if (+scrollY) { await p.mouse.wheel(0, +scrollY); await p.waitForTimeout(2500); }
  await p.screenshot({ path: out, fullPage: full === '1' });
  console.log(errors.slice(0, 10).join('\n') || 'no errors');
  await b.close();
})();
