import { expect, test } from '@playwright/test';

// The commercial message is in the first frame, without waiting for the 3D scene.
for (const [path, cta, more, claim] of [
  ['/', 'Parlem', 'Imagina la teva web', 'La teva web per menys d’un cafè al dia.'],
  ['/es', 'Hablemos', 'Imagina tu web', 'Tu web por menos de un café al día.'],
] as const) {
  test(`home ${path}: title, price and CTA in the first viewport, no daily price`, async ({ page }) => {
    await page.goto(path);
    const stage = page.locator('section[aria-labelledby="hero-title"]');
    await expect(stage.getByRole('heading', { level: 1 })).toBeInViewport();
    await expect(stage.getByText(claim)).toBeInViewport();
    await expect(stage.getByText('39 €')).toBeInViewport();
    await expect(stage.getByRole('link', { name: cta })).toBeInViewport();
    await stage.getByRole('link', { name: more }).click();
    await expect(page.locator('#estils')).toBeInViewport();
    const html = await page.content();
    expect(html).not.toMatch(/1,28|€\s*\/\s*(dia|día)|al (dia|día) \(/);
  });
}
