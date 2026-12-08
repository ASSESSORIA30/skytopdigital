import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = [
  '/', '/serveis', '/serveis/webs-premium', '/serveis/software-i-automatitzacio', '/tarifes', '/parlem', '/projectes',
  '/blog', '/blog/web-per-subscripcio-o-pagament-unic', '/nosaltres', '/avis-legal', '/privadesa', '/cookies', '/condicions-subscripcio',
  '/projectes/crm-assessoria', '/es', '/es/proyectos/crm-assessoria', '/es/servicios/inteligencia-artificial', '/es/tarifas', '/es/hablemos', '/es/proyectos', '/es/blog',
];

test.describe('public pages', () => {
  for (const path of PAGES) {
    test(`renders ${path} without errors, overflow or serious a11y violations`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      const res = await page.goto(path, { waitUntil: 'networkidle' });
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      // No horizontal scroll at any viewport.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      const axe = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      const serious = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
});

test('localized SEO: lang, canonical and hreflang', async ({ page }) => {
  await page.goto('/serveis/software-i-automatitzacio');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
  const es = await page.locator('link[rel="alternate"][hreflang="es"]').getAttribute('href');
  expect(es).toContain('/es/servicios/software-y-automatizacion');
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
  await page.goto('/es/servicios/software-y-automatizacion');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});

test('local and AI keyword targeting in both languages', async ({ page }) => {
  const cases = [
    { path: '/serveis/intelligencia-artificial', title: /Agència d’IA a Lleida/, h1: /Lleida/, faq: 'Què és WhatsApp IA per a empreses?' },
    { path: '/es/servicios/inteligencia-artificial', title: /Agencia de IA en Lleida/, h1: /Lleida/, faq: '¿Qué es WhatsApp IA para empresas?' },
    { path: '/serveis/software-i-automatitzacio', title: /Automatització amb IA per a empreses/, h1: /Automatització amb IA/, faq: 'Què és l’automatització amb IA per a empreses?' },
    { path: '/es/servicios/software-y-automatizacion', title: /Automatización con IA para empresas/, h1: /Automatización con IA/, faq: '¿Qué es la automatización con IA para empresas?' },
  ];
  for (const c of cases) {
    await page.goto(c.path);
    await expect(page).toHaveTitle(c.title);
    await expect(page.locator('h1')).toHaveText(c.h1);
    await expect(page.locator('summary', { hasText: c.faq })).toBeVisible();
    // Visible NAP in the footer matches the LocalBusiness schema.
    await expect(page.locator('footer address')).toContainText('Av. de les Garrigues, 21, local 1, 25001 Lleida');
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const org = ld.map((t) => JSON.parse(t)).find((d) => d['@type'] === 'ProfessionalService');
    expect(org.address.addressLocality).toBe('Lleida');
    expect(org.address.postalCode).toBe('25001');
  }
});

test('blog articles declare x-default and link to the related service', async ({ page }) => {
  await page.goto('/blog/agents-ia-whatsapp-que-poden-fer');
  const xd = await page.locator('link[rel="alternate"][hreflang="x-default"]').getAttribute('href');
  expect(xd).toMatch(/\/blog\/agents-ia-whatsapp-que-poden-fer$/);
  await page.getByRole('link', { name: /Agència d’IA a Lleida: agents i WhatsApp IA/ }).click();
  await expect(page).toHaveURL(/\/serveis\/intelligencia-artificial$/);
});

test('language switcher keeps the equivalent page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'switcher is identical on mobile');
  await page.goto('/serveis/intelligencia-artificial');
  await page.getByRole('link', { name: /castellano|castellà/i }).click();
  await expect(page).toHaveURL(/\/es\/servicios\/inteligencia-artificial$/);
});

test('Parlem: 3-step commercial configurator sends the request', async ({ page }) => {
  await page.goto('/parlem');
  await page.getByRole('button', { name: /Continua/ }).click();
  await expect(page.getByText('Tria almenys una opció.')).toBeVisible();
  await page.getByText('Una web nova').click();
  await page.getByText('Automatitzar processos').click();
  await page.getByRole('button', { name: /Continua/ }).click();
  await page.getByRole('textbox', { name: 'Nom i cognoms' }).fill('Persona Prova');
  await page.getByRole('textbox', { name: 'Correu electrònic' }).fill('prova@example.com');
  await page.getByRole('textbox', { name: 'Nom del negoci' }).fill('Negoci Prova');
  await page.getByRole('checkbox', { name: /política de privadesa/ }).check();
  await page.getByRole('button', { name: /Continua/ }).click();
  await expect(page.getByText('Web Premium')).toBeVisible();
  await expect(page.getByText('Preu validat', { exact: false })).toBeVisible();
  await expect(page.getByText('Pressupost a mida')).toBeVisible();
  await page.getByRole('button', { name: 'Envia la sol·licitud' }).click();
  await expect(page.getByText('Gràcies, Persona.')).toBeVisible();
});

test('old URLs redirect to the new structure', async ({ request }) => {
  for (const [from, to] of [['/plans', '/tarifes'], ['/configurador', '/parlem'], ['/lab', '/'], ['/insights', '/blog']]) {
    const res = await request.get(from!, { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(res.headers()['location']).toContain(to);
  }
});

test('the quote API ignores prices sent by the browser', async ({ request }) => {
  const res = await request.post('/api/quote', { data: { items: [{ productId: 'web-premium', monthlyPriceCents: 1 }] } });
  const q = await res.json();
  expect(q.netCents).toBe(7900);
});

test('private areas are not indexable and preview robots block crawling', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toMatch(/Disallow: \//);
});
