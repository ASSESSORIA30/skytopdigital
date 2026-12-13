import { test, expect } from '@playwright/test';

test.describe('SkyTop immersive homepage — only manual reveal', () => {
  for (const locale of ['ca', 'es'] as const) {
    test('full viewport, commercial copy and CTA: ' + locale, async ({ page }) => {
      await page.goto(locale === 'ca' ? '/' : '/es');
      const hero = page.locator('#immersive-ai');
      await expect(hero).toBeVisible();
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(hero.locator('h1')).toContainText(locale === 'ca' ? 'Webs que venen.' : 'Webs que venden.');
      const bounds = await hero.boundingBox();
      const viewport = page.viewportSize();
      expect(bounds && viewport && Math.abs(bounds.width - viewport.width)).toBeLessThanOrEqual(2);
      expect(bounds && viewport && Math.abs(bounds.height - viewport.height)).toBeLessThanOrEqual(2);
      await expect(hero.locator('canvas')).toHaveCount(2);
      await expect(hero.getByRole('button')).toHaveCount(0);
      await expect(hero.getByRole('link', { name: /efecte a la meva web|efecto en mi web/i })).toHaveAttribute('href', /efecte=cyborg-reveal/);
    });
  }

  test('manual desktop input: no idle robot, wheel gated, unlock after real pixels', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mouse input');
    await page.addInitScript(() => sessionStorage.setItem('skytop-entrance-v1', '1'));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const hero = page.locator('#immersive-ai');
    const canvas = hero.locator('canvas[data-renderer="canvas2d"]');
    await expect(canvas).toHaveAttribute('data-ready', 'true');
    await expect(hero).toHaveAttribute('data-gate', 'locked');
    await page.waitForTimeout(3000);
    await expect(canvas).toHaveAttribute('data-coverage', '0.00000');
    await page.mouse.wheel(0, 800);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Canvas not visible');
    await page.mouse.move(box.x + box.width * .15, box.y + box.height * .25);
    await page.mouse.move(box.x + box.width * .82, box.y + box.height * .55, { steps: 20 });
    await expect.poll(async () => Number(await canvas.getAttribute('data-coverage'))).toBeGreaterThan(0.002);
    await expect(hero).toHaveAttribute('data-gate', 'open');
    await page.mouse.wheel(0, 800);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });

  test('escape and reduced motion never trap navigation', async ({ page }) => {
    await page.addInitScript(() => sessionStorage.setItem('skytop-entrance-v1', '1'));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/');
    const hero = page.locator('#immersive-ai');
    await expect(hero).toHaveAttribute('data-gate', 'locked');
    await page.keyboard.press('Escape');
    await expect(hero).toHaveAttribute('data-gate', 'open');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(hero).toHaveAttribute('data-gate', 'open');
  });

  test('configurator records the requested immersive effect', async ({ page }) => {
    await page.goto('/parlem?efecte=cyborg-reveal');
    await expect(page.getByText('Efecte seleccionat: Humà → Cíborg (revelat fluid)')).toBeVisible();
  });
});
