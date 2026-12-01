// Prints axe serious/critical violations with selectors. Usage: node e2e/axe-report.mjs <baseUrl> <paths...>
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
const [base, ...paths] = process.argv.slice(2);
const b = await chromium.launch();
for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  const ctx = await b.newContext({ viewport: vp, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  for (const path of paths) {
    await p.goto(base + path, { waitUntil: 'networkidle' });
    const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    for (const v of r.violations.filter((v) => ['serious', 'critical'].includes(v.impact))) {
      for (const n of v.nodes.slice(0, 6)) console.log(vp.width, path, v.id, n.target.join(' '), (n.any[0]?.message ?? '').slice(0, 110));
    }
  }
}
await b.close();
