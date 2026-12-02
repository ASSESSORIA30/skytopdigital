// Research helper: screenshots + text/links of reference pages (not shipped).
import { chromium } from 'playwright';
import fs from 'node:fs';
const [out, ...urls] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
for (const [i, url] of urls.entries()) {
  const p = await ctx.newPage();
  try {
    await p.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    await p.waitForTimeout(2500);
    await p.screenshot({ path: `${out}/${i}.png`, fullPage: false });
    const data = await p.evaluate(() => ({
      title: document.title,
      text: document.body.innerText.slice(0, 6000),
      links: [...document.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => h.includes('codexrui')).slice(0, 400),
    }));
    fs.writeFileSync(`${out}/${i}.json`, JSON.stringify({ url, ...data }, null, 1));
    console.log(i, url, data.title, data.links.length);
  } catch (e) { console.log(i, url, 'ERR', e.message.slice(0, 120)); }
  await p.close();
}
await b.close();
