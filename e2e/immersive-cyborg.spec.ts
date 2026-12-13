import { test, expect } from '@playwright/test';

test.describe('SkyTop Immersive Hero — Humà a Cíborg', () => {
  for (const locale of ['ca', 'es'] as const) {
    test('retrats i controls accessibles a ' + locale, async ({ page }) => {
      const prefix = locale === 'ca' ? '' : '/es';
      const errors: string[] = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(prefix + '/', { waitUntil: 'domcontentloaded' });
      const showcase = page.locator('#immersive-ai');
      await expect(showcase).toBeVisible();
      await expect(showcase.getByRole('heading', { level: 2 })).toContainText(
        locale === 'ca' ? 'IL·LIMITAT.' : 'ILIMITADO.',
      );
      await expect(showcase.locator('canvas')).toHaveCount(2);
      await expect(showcase.locator('img[src="/immersive/cyborg-portrait.webp"]')).toHaveCount(1);
      const full = showcase.getByRole('button', { name: /Cíborg complet|Cíborg completo/i });
      await full.click();
      await expect(full).toHaveAttribute('aria-pressed', 'true');
      const reveal = showcase.getByRole('button', { name: /Revelat|Revelado/i });
      await reveal.click();
      await expect(reveal).toHaveAttribute('aria-pressed', 'true');
      const cta = showcase.getByRole('link', { name: /efecte a la meva web|efecto en mi web/i });
      await expect(cta).toHaveAttribute('href', /efecte=cyborg-reveal/);
      expect(errors).toEqual([]);
    });
  }

  test('el configurador identifica el revelat sol·licitat', async ({ page }) => {
    await page.goto('/configurador?efecte=cyborg-reveal');
    await expect(page.getByText('Efecte seleccionat: Humà → Cíborg (revelat fluid)')).toBeVisible();
    await expect(page.getByText('Una web nova')).toBeVisible();
  });

  test('moviment reduït: es pot alternar sense obligar a animar', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const showcase = page.locator('#immersive-ai');
    const full = showcase.getByRole('button', { name: /Cíborg complet/i });
    await full.click();
    await expect(full).toHaveAttribute('aria-pressed', 'true');
    await expect(showcase.getByRole('button', { name: /Automàtic/i })).toBeDisabled();
  });
});
