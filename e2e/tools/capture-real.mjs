// Captures REAL public websites of portfolio projects: cover screenshot, mobile screenshot and a
// short scroll recording. Provisional material until the owner provides the originals.
// Usage: node e2e/tools/capture-real.mjs <slug> <url>
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
const [slug, url] = process.argv.slice(2);
const dir = `media-src/${slug}`; fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const dismiss = async (p) => { for (const t of ['Acceptar', 'Accepta', 'Aceptar', 'Acepto', 'Accept', "D'acord", 'Entesos', 'OK']) { const el = p.getByRole('button', { name: new RegExp(`^${t}`, 'i') }).first(); if (await el.isVisible().catch(() => false)) { await el.click().catch(() => {}); break; } } };
// Desktop cover + recording
{
  const tCtx = Date.now();
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1, recordVideo: { dir, size: { width: 1600, height: 1000 } }, locale: 'ca-ES' });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(3500); await dismiss(p); await p.waitForTimeout(800);
  await p.screenshot({ path: `${dir}/cover.png` });
  const t0 = Date.now();
  for (let i = 0; i < 60; i++) { await p.mouse.wheel(0, 70); await p.waitForTimeout(110); }
  await p.waitForTimeout(600);
  for (let i = 0; i < 30; i++) { await p.mouse.wheel(0, -140); await p.waitForTimeout(80); }
  await p.waitForTimeout(800);
  console.log('desktop recorded', Date.now() - t0, 'ms', await p.title());
  const v = p.video(); await ctx.close();
  // Trim the page-load part so the recording starts on the loaded page.
  const skip = Math.max(0, (t0 - tCtx) / 1000 - 0.6).toFixed(2);
  const { execFileSync } = await import('node:child_process');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', skip, '-i', await v.path(), '-an', '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-pix_fmt', 'yuv420p', `${dir}/desktop.mp4`]);
  fs.rmSync(await v.path()); fs.rmSync(`${dir}/desktop.webm`, { force: true });
}
{
  const ctx = await b.newContext({ ...devices['iPhone 14'], locale: 'ca-ES' });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }).catch(() => {});
  await p.waitForTimeout(3000); await dismiss(p); await p.waitForTimeout(600);
  await p.screenshot({ path: `${dir}/mobile-cover.png` });
  await ctx.close();
}
await b.close();
