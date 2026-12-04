import { expect, test } from '@playwright/test';

test('rapid dish changes keep the photograph, details and order on the same dish', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/carta');
  const next = page.getByRole('button', { name: 'Següent' });
  const add = page.getByRole('button', { name: 'Afegeix a la comanda' });
  await expect(add).toBeInViewport({ ratio: 1 });
  await add.click();
  await next.click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('button', { name: 'Lima cruixent' })).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('#fitxa-title')).toHaveText('Lima cruixent');
  await expect(page.locator('[data-scene="lime"]')).toHaveCSS('opacity', '1');
  for (const hidden of await page.locator('[data-scene][inert]').all()) {
    await expect(hidden).toHaveCSS('opacity', '0');
  }
  await add.click();
  const order = page.getByRole('button', { name: /^Comanda/ });
  await order.focus();
  await page.keyboard.press('Enter');
  const drawer = page.getByRole('dialog');
  await expect(drawer.getByText('Total')).toContainText('26,40');
  await drawer.getByRole('button', { name: 'Treu Doble caliu' }).click();
  await expect(drawer.getByText('Total')).toContainText('12,50');
  await page.keyboard.press('Escape');
  await expect(order).toBeFocused();
});
