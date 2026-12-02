import { chromium } from 'playwright';
const [url] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(4000);
console.log(await p.evaluate(() => [...document.querySelectorAll('section[data-col] .aero-pop')].slice(0, 3).map((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return { op: cs.opacity, anim: cs.animationName, ps: cs.animationPlayState, delay: cs.animationDelay, h: r.height, y: r.y }; })));
await b.close();
