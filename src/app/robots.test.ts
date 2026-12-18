import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/i18n/navigation', () => ({ getPathname: ({ href }: { href: string }) => href }));

async function loadRobots(live: boolean) {
  vi.resetModules();
  vi.stubEnv('SITE_LIVE', live ? 'true' : 'false');
  delete process.env.NEXT_PUBLIC_SITE_URL;
  return (await import('./robots')).default();
}

afterEach(() => vi.unstubAllEnvs());

describe('robots.txt', () => {
  it('permet indexar la web en producció i apunta al sitemap de www', async () => {
    const r = await loadRobots(true);
    const rules = [r.rules].flat();
    const all = rules.find((x) => x.userAgent === '*')!;
    expect(all.allow).toBe('/');
    expect([all.disallow].flat()).not.toContain('/');
    // Cap bot de cerca (Googlebot, Bingbot, OAI-SearchBot, PerplexityBot…) queda bloquejat.
    const blocked = rules.filter((x) => [x.disallow].flat().includes('/')).flatMap((x) => [x.userAgent].flat());
    for (const bot of ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot']) expect(blocked).not.toContain(bot);
    expect(r.sitemap).toBe('https://www.skytopdigital.com/sitemap.xml');
  });

  it('bloqueja tot fora de producció (previsualitzacions)', async () => {
    const r = await loadRobots(false);
    expect(r.rules).toEqual([{ userAgent: '*', disallow: '/' }]);
  });
});
