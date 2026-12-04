import { expect, test } from '@playwright/test';

test('a creative demo sends a combined preference through Parlem', async ({ page }) => {
  await page.route('**/api/leads', async (route) => {
    await route.fulfill({ json: { ok: true, demo: true } });
  });
  await page.goto('/');
  const styles = page.getByRole('region', { name: 'Imagina la teva web' });
  await expect(styles.getByRole('heading', { level: 3 })).toHaveCount(3);
  await styles.getByRole('link', { name: 'Explora DIMENSION' }).click();
  await expect(page).toHaveURL(/\/prototips\/dimension$/);
  await page.getByRole('link', { name: 'Vull una web amb aquest estil' }).first().click();
  await expect(page).toHaveURL(/\/parlem\?estil=dimension$/);
  await expect(page.getByRole('checkbox', { name: 'DIMENSION' })).toBeChecked();
  await page.getByText('MOTION', { exact: true }).click();
  await page.getByRole('button', { name: /Continua/ }).click();
  await page.getByRole('textbox', { name: 'Nom i cognoms' }).fill('Persona Prova');
  await page.getByRole('textbox', { name: 'Correu electrònic' }).fill('prova@example.com');
  await page.getByRole('textbox', { name: 'Nom del negoci' }).fill('Negoci Prova');
  await page.getByRole('checkbox', { name: /política de privadesa/ }).check();
  await page.getByRole('button', { name: /Continua/ }).click();
  const submission = page.waitForRequest((request) => new URL(request.url()).pathname === '/api/leads');
  await page.getByRole('button', { name: 'Envia la sol·licitud' }).click();
  expect((await submission).postDataJSON().answers.creativeStyles).toEqual(['dimension', 'motion']);
  await expect(page.getByText('Gràcies, Persona.')).toBeVisible();
});

test('sound is opt-in and follows the selected demo', async ({ page }) => {
  const tracks: string[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith('/proto/audio/')) tracks.push(pathname.split('/').at(-1)!);
  });
  await page.goto('/es/prototipos/flow', { waitUntil: 'networkidle' });
  const switcher = page.getByRole('navigation', { name: 'Estilos creativos' });
  await expect(switcher.getByRole('link', { name: 'FLOW' })).toHaveAttribute('aria-current', 'page');
  expect(tracks).toEqual([]);
  await page.getByRole('button', { name: 'SOUND OFF' }).click();
  await expect(page.getByRole('button', { name: 'SOUND ON' })).toHaveAttribute('aria-pressed', 'true');
  // candidate B by default, with this style's interaction effects, loaded only now
  await expect.poll(() => [...tracks].sort()).toEqual(['flow-b.mp3', 'flow-hover.wav', 'flow-select.wav']);
  await page.getByRole('button', { name: 'Pista B. Cambia a la pista A' }).click();
  await expect(page).toHaveURL(/pista=a/);
  await expect.poll(() => tracks).toContain('flow-a.mp3');
  await switcher.getByRole('link', { name: 'MOTION' }).click();
  await expect(page).toHaveURL(/\/es\/prototipos\/motion/);
  await expect.poll(() => tracks).toEqual(expect.arrayContaining(['motion-a.mp3', 'motion-hover.wav', 'motion-select.wav']));
  expect(tracks.some((t) => /^(flow|dimension|motion)\.mp3$/.test(t))).toBe(false);
  await page.getByRole('button', { name: 'SOUND ON' }).click();
  await expect(page.getByRole('button', { name: 'SOUND OFF' })).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('skytop-creative-sound'))).toMatch(/^off:/);
});
