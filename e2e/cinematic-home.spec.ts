import { expect, test } from '@playwright/test';

test('entrance opens once per session, reverses before completion and reveals unchanged hero', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const intro = page.locator('[data-logo-entrance]');
  await expect(intro).toBeVisible();
  await expect(intro.locator('[data-logo-piece]')).toHaveCount(4);
  await expect(intro.getByRole('button', { name: 'Fes scroll per entrar' })).toBeVisible();
  if (!isMobile) {
    await page.mouse.move(400, 300);
    await page.mouse.wheel(0, 180);
    await expect.poll(async () => Number(await intro.getAttribute('data-progress'))).toBeGreaterThan(.25);
    await expect.poll(async () => Number(await intro.evaluate(el => (el as HTMLElement).style.getPropertyValue('--spread')))).toBeGreaterThan(.2);
    await page.mouse.wheel(0, -180);
    await expect.poll(async () => Number(await intro.getAttribute('data-progress'))).toBeLessThan(.02);
    await page.mouse.wheel(0, 650);
  } else {
    await intro.getByRole('button', { name: 'Fes scroll per entrar' }).click();
  }
  await expect(intro).not.toBeVisible();
  await expect(page.locator('#immersive-ai')).toBeInViewport();
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('skytop-entrance-v2'))).toBe('1');
  await page.reload();
  await expect(intro).not.toBeVisible();
});

test('styles are explicitly proposals with a demo and a selection link', async ({ page }) => {
  await page.goto('/');
  const styles = page.locator('#estils');
  await expect(styles.getByText('PROPOSTES DE DISSENY WEB')).toBeVisible();
  for (const style of ['flow', 'dimension', 'motion']) {
    const row = styles.locator('[data-style="' + style + '"]');
    await expect(row.getByRole('link', { name: 'Explora ' + style.toUpperCase() })).toHaveAttribute('href', '/prototips/' + style);
    await expect(row.getByRole('link', { name: /Vull una web amb aquest estil/ })).toHaveAttribute('href', /estil=/);
  }
});

test('Caliu expands to viewport, visits every dish and releases native scroll', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('skytop-entrance-v2', '1'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const section = page.locator('#caliu-experience');
  await expect(section).toHaveAttribute('data-enhanced', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#immersive-ai')).toHaveAttribute('data-gate', 'open');
  async function scrollAt(fraction: number) {
    await section.evaluate((el, f) => {
      const start = el.getBoundingClientRect().top + window.scrollY;
      const sticky = el.firstElementChild as HTMLElement;
      window.scrollTo({ top: start + (el.getBoundingClientRect().height - sticky.getBoundingClientRect().height) * f, behavior: 'instant' });
    }, fraction);
  }
  await scrollAt(.20);
  await expect(section).toHaveAttribute('data-fullscreen', 'true');
  for (const [index, fraction] of [.18, .42, .66, .90].entries()) {
    await scrollAt(fraction);
    await expect(section).toHaveAttribute('data-selected', String(index));
    await expect(section.locator('[data-caliu-scene]').nth(index)).toHaveAttribute('aria-hidden', 'false');
  }
  await expect(section.getByRole('link', { name: 'Obre la carta' })).toHaveAttribute('href', '/carta');
  await section.evaluate(el => window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().bottom + 150, behavior: 'instant' }));
  await expect(section).toHaveAttribute('data-fullscreen', 'false');
  expect(await section.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThan(0);
});

test('reduced motion skips the intro and all Caliu dishes remain readable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('[data-logo-entrance]')).not.toBeVisible();
  const section = page.locator('#caliu-experience');
  await expect(section).toHaveAttribute('data-enhanced', 'false');
  await expect(section.getByRole('heading', { level: 3 })).toHaveCount(4);
  await expect(section.locator('[aria-hidden="true"][data-caliu-scene]')).toHaveCount(0);
});
