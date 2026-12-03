import { expect, test, type Page } from '@playwright/test';

/**
 * The three ways into «Parlem», in Catalan and Spanish, against the REAL lead API. In the test
 * environment (no database) the API validates the request, recomputes the quote on the server and
 * answers with what it received, without storing or sending anything; these tests read that answer.
 */

const L = {
  ca: {
    home: '/', plans: '/tarifes', talk: /\/parlem\?/,
    choose: (n: string) => `Vull el pla ${n}`, reference: 'Referència:',
    styles: 'Imagina la teva web', withStyle: 'Vull una web amb aquest estil', combine: 'Combina idees d’estils diferents',
    next: 'Continua', name: 'Nom i cognoms', email: 'Correu electrònic', company: 'Nom del negoci', privacy: /política de privadesa/,
    send: 'Envia la sol·licitud', thanks: 'Gràcies, Persona.', received: 'Entorn de prova: dades que ha rebut el servidor',
  },
  es: {
    home: '/es', plans: '/es/tarifas', talk: /\/es\/hablemos\?/,
    choose: (n: string) => `Quiero el plan ${n}`, reference: 'Referencia:',
    styles: 'Imagina tu web', withStyle: 'Quiero una web con este estilo', combine: 'Combina ideas de distintos estilos',
    next: 'Continuar', name: 'Nombre y apellidos', email: 'Correo electrónico', company: 'Nombre del negocio', privacy: /política de privacidad/,
    send: 'Envía la solicitud', thanks: 'Gracias, Persona.', received: 'Entorno de prueba: datos que ha recibido el servidor',
  },
} as const;
type Lang = keyof typeof L;

const PLANS = [
  { id: 'web-essential', name: 'Essential', cents: 3900 },
  { id: 'web-premium', name: 'Premium', cents: 7900 },
  { id: 'web-signature', name: 'Signature', cents: 14900 },
] as const;

const CASES = [
  { slug: 'modulardom', name: 'ModularDom', cta: { ca: 'Parlem d’una web així', es: 'Hablemos de una web así' } },
  { slug: 'crm-assessoria', name: 'CRM Assessoria', cta: { ca: 'Parlem d’un projecte així', es: 'Hablemos de un proyecto así' } },
] as const;

interface Received {
  locale: string;
  answers: { entry?: string; referenceProject?: string; needs?: string[]; level?: string; creativeStyles?: string[] };
  items: { productId: string }[];
  quote: { lines: { productId: string; monthlyCents: number }[]; netCents: number };
}

// Each test gets its own client address, so the API rate limit (per address) never mixes tests locally.
test.beforeEach(async ({ page }, info) => {
  if (!process.env.E2E_BASE_URL) await page.setExtraHTTPHeaders({ 'x-forwarded-for': `10.9.${info.workerIndex}.${(info.repeatEachIndex * 50 + info.retry + Math.floor(Math.random() * 200)) % 250}` });
});

/** Steps 2 and 3 of «Parlem», then the request. Returns what the browser sent and what the server received. */
async function finish(page: Page, lang: Lang) {
  const t = L[lang];
  await page.getByRole('button', { name: new RegExp(t.next) }).click();
  await page.getByRole('textbox', { name: t.name }).fill('Persona Prova');
  await page.getByRole('textbox', { name: t.email }).fill('prova@example.com');
  await page.getByRole('textbox', { name: t.company }).fill('Negoci Prova');
  await page.getByRole('checkbox', { name: t.privacy }).check();
  await page.getByRole('button', { name: new RegExp(t.next) }).click();
  const response = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/leads');
  await page.getByRole('button', { name: t.send }).click();
  const res = await response;
  expect(res.status()).toBe(200);
  const body = (await res.json()) as { ok: boolean; demo?: boolean; received?: Received };
  const sent = res.request().postDataJSON() as Received;
  await expect(page.getByText(t.thanks)).toBeVisible();
  expect(body.ok).toBe(true);
  if (body.demo) await expect(page.getByText(t.received)).toBeVisible();
  return { sent, received: body.received };
}

for (const lang of ['ca', 'es'] as const) {
  const t = L[lang];

  for (const c of CASES) {
    test(`${lang}: from the ${c.name} case to «Parlem» with the case as reference`, async ({ page }) => {
      await page.goto(lang === 'ca' ? `/projectes/${c.slug}` : `/es/proyectos/${c.slug}`);
      await expect(page.getByRole('heading', { level: 1, name: c.name })).toBeVisible();
      await page.getByRole('link', { name: c.cta[lang] }).first().click();
      await expect(page).toHaveURL(new RegExp(`${t.talk.source}origen=${c.slug}$`));
      await expect(page.getByText(t.reference)).toBeVisible();
      await expect(page.getByText(c.name, { exact: true })).toBeVisible();
      const { sent, received } = await finish(page, lang);
      expect(sent.answers.entry).toBe(`case:${c.slug}`);
      expect(sent.answers.referenceProject).toBe(c.slug);
      if (received) {
        expect(received.locale).toBe(lang);
        expect(received.answers.entry).toBe(`case:${c.slug}`);
        expect(received.answers.referenceProject).toBe(c.slug);
      }
    });
  }

  for (const plan of PLANS) {
    test(`${lang}: from «${plan.name}» in Tarifes to «Parlem» with the plan selected`, async ({ page }) => {
      await page.goto(t.plans);
      await page.getByRole('link', { name: t.choose(plan.name) }).click();
      await expect(page).toHaveURL(new RegExp(`${t.talk.source}p=${plan.id}$`));
      await expect(page.getByRole('radio', { name: new RegExp(`^${plan.name}`) })).toBeChecked();
      const { sent, received } = await finish(page, lang);
      expect(sent.answers.entry).toBe(`plan:${plan.id}`);
      expect(sent.items).toEqual([{ productId: plan.id }]);
      if (received) {
        // The amount is recomputed on the server from the catalog, never taken from the browser.
        expect(received.quote.lines).toEqual([expect.objectContaining({ productId: plan.id, monthlyCents: plan.cents })]);
        expect(received.quote.netCents).toBe(plan.cents);
      }
    });
  }

  test(`${lang}: the home plan sheet opens «Parlem» with each plan selected`, async ({ page }) => {
    for (const plan of PLANS) {
      await page.goto(t.home);
      await page.locator('#tarifes').getByRole('link', { name: t.choose(plan.name) }).click();
      await expect(page).toHaveURL(new RegExp(`${t.talk.source}p=${plan.id}$`));
      await expect(page.getByRole('radio', { name: new RegExp(`^${plan.name}`) })).toBeChecked();
    }
  });

  test(`${lang}: from «${t.styles}» with a combination of styles`, async ({ page }) => {
    await page.goto(t.home);
    const region = page.getByRole('region', { name: t.styles });
    await region.getByRole('link', { name: t.withStyle }).first().click();
    await expect(page).toHaveURL(new RegExp(`${t.talk.source}estil=flow$`));
    await expect(page.getByRole('checkbox', { name: 'FLOW' })).toBeChecked();
    await page.getByText('MOTION', { exact: true }).click();
    const { sent, received } = await finish(page, lang);
    expect(sent.answers.entry).toBe('styles');
    expect(sent.answers.creativeStyles).toEqual(['flow', 'motion']);
    if (received) expect(received.answers.creativeStyles).toEqual(['flow', 'motion']);
  });

  test(`${lang}: «${t.combine}» opens «Parlem» ready to pick several styles`, async ({ page }) => {
    await page.goto(t.home);
    await page.getByRole('link', { name: t.combine }).click();
    await expect(page).toHaveURL(new RegExp(`${t.talk.source}estil=combina$`));
    for (const s of ['FLOW', 'DIMENSION', 'MOTION']) await expect(page.getByRole('checkbox', { name: s })).not.toBeChecked();
  });
}
