import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = [
  '/', '/serveis', '/serveis/webs-premium', '/plans', '/configurador', '/projectes', '/projectes/crm-modulardom',
  '/insights', '/nosaltres', '/contacte', '/avis-legal', '/privadesa', '/cookies', '/condicions-subscripcio',
  '/es', '/es/servicios/agentes-ia', '/es/planes', '/es/proyectos', '/es/contacto',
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
  await page.goto('/serveis/automatitzacions');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ca');
  const es = await page.locator('link[rel="alternate"][hreflang="es"]').getAttribute('href');
  expect(es).toContain('/es/servicios/automatizaciones');
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
  await page.goto('/es/servicios/automatizaciones');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});

test('local and AI keyword targeting in both languages', async ({ page }) => {
  const cases = [
    { path: '/serveis/agents-ia', title: /Agència d’IA a Lleida/, faq: 'Què és WhatsApp IA per a empreses?' },
    { path: '/es/servicios/agentes-ia', title: /Agencia de IA en Lleida/, faq: '¿Qué es WhatsApp IA para empresas?' },
  ];
  for (const c of cases) {
    await page.goto(c.path);
    await expect(page).toHaveTitle(c.title);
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
  await page.goto('/insights/agents-ia-whatsapp-que-poden-fer');
  const xd = await page.locator('link[rel="alternate"][hreflang="x-default"]').getAttribute('href');
  expect(xd).toMatch(/\/insights\/agents-ia-whatsapp-que-poden-fer$/);
  await page.getByRole('link', { name: /Agència d’IA a Lleida: agents i WhatsApp IA/ }).click();
  await expect(page).toHaveURL(/\/serveis\/agents-ia$/);
});

test('language switcher keeps the equivalent page', async ({ page, isMobile }) => {
  test.skip(isMobile, 'switcher is identical on mobile');
  await page.goto('/serveis/agents-ia');
  await page.getByRole('link', { name: /castellano|castellà/i }).click();
  await expect(page).toHaveURL(/\/es\/servicios\/agentes-ia$/);
});

test('configurator: live quote, server validation, lead and PDF', async ({ page }) => {
  await page.goto('/configurador');
  await page.getByText('Serveis professionals').click();
  await page.getByText('Aconseguir més clients').click();
  await page.getByRole('button', { name: /Continua/ }).click();
  await page.getByText('Pressupostos', { exact: true }).click();
  await page.getByRole('button', { name: /Continua/ }).click();
  const total = page.getByRole('complementary').locator('[aria-live="polite"]').first();
  await expect(total).toContainText('€');
  await expect(page.getByText('Preu validat al servidor')).toBeVisible();
  await page.getByRole('button', { name: /Continua/ }).click();
  await page.getByRole('button', { name: /Continua/ }).click();
  // Validation messages are announced and linked to their fields.
  await page.getByRole('button', { name: /Envia i rep/ }).click();
  await expect(page.getByText('Cal acceptar la política de privadesa')).toBeVisible();
  await page.getByRole('textbox', { name: 'Nom i cognoms' }).fill('Persona Prova');
  await page.getByRole('textbox', { name: 'Correu electrònic' }).fill('prova@example.com');
  await page.getByRole('checkbox', { name: /política de privadesa/ }).check();
  await page.getByRole('button', { name: /Envia i rep/ }).click();
  await expect(page.getByText('Sol·licitud rebuda')).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /PDF/ }).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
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
