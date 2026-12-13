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

test('Caliu starts as a card, expands, pins and uses the original menu transitions', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('skytop-entrance-v2', '1'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const section = page.locator('#caliu-experience');
  await expect(section).toHaveAttribute('data-enhanced', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#immersive-ai')).toHaveAttribute('data-gate', 'open');
  const track = section.locator('[data-caliu-track]');
  const sticky = section.locator('[data-caliu-sticky]');
  const frame = section.locator('[data-caliu-frame]');
  const menu = section.locator('[data-menu-mode="embedded"]');
  const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
  const viewportHeight = await page.evaluate(() => innerHeight);
  async function scrollAt(fraction: number) {
    await track.evaluate((el, f) => {
      const pin = el.querySelector('[data-caliu-sticky]')!;
      window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top + (el.getBoundingClientRect().height - pin.getBoundingClientRect().height) * f, behavior: 'instant' });
    }, fraction);
  }
  await scrollAt(0);
  await expect(section).toHaveAttribute('data-fullscreen', 'false');
  await expect.poll(async () => (await frame.boundingBox())?.width ?? Infinity).toBeLessThan(viewportWidth * .95);
  await expect(menu.locator('[data-scene]')).toHaveCount(4);
  await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
  for (const [index, fraction] of [.23, .43, .63, .86].entries()) {
    await scrollAt(fraction);
    await expect(section).toHaveAttribute('data-fullscreen', 'true');
    await expect(menu).toHaveAttribute('data-selected-dish', String(index));
    await expect.poll(async () => Math.abs((await sticky.boundingBox())?.y ?? Infinity)).toBeLessThan(3);
    await expect.poll(async () => Math.abs(((await frame.boundingBox())?.width ?? 0) - viewportWidth)).toBeLessThan(3);
    await expect.poll(async () => Math.abs(((await frame.boundingBox())?.height ?? 0) - viewportHeight)).toBeLessThan(3);
    const scene = menu.locator('[data-scene]').nth(index);
    await expect(scene).not.toHaveAttribute('inert', '');
    await expect(scene).toHaveCSS('opacity', '1');
    const burger = scene.locator('[data-food]');
    await expect.poll(() => burger.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect.poll(async () => (await burger.boundingBox())?.width ?? 0).toBeGreaterThan(85);
    await expect(menu.getByRole('link', { name: /Obre la carta de Caliu:/ })).toHaveAttribute('href', '/carta');
  }
  // Reverse travel uses the same menu, without going back to the homepage hero.
  await scrollAt(.43);
  await expect(menu).toHaveAttribute('data-selected-dish', '1');
  await menu.getByRole('button', { name: 'Fum de bosc' }).click();
  await expect(menu).toHaveAttribute('data-selected-dish', '2');
  await scrollAt(.96);
  await expect(menu).toHaveAttribute('data-selected-dish', '3');
  await track.evaluate(el => window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().bottom + 150, behavior: 'instant' }));
  await expect(section).toHaveAttribute('data-fullscreen', 'false');
  expect(await section.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThan(0);
});

test('website preview images are navigable, including private project fallback', async ({ page }) => {
  await page.goto('/');
  for (const style of ['flow', 'dimension', 'motion']) {
    await expect(page.locator('[data-preview-link="' + style + '"]')).toHaveAttribute('href', '/prototips/' + style);
  }
  const modular = page.locator('[data-project-preview="modulardom"] [data-project-visit]');
  await expect(modular).toHaveAttribute('href', 'https://www.modulardom.com');
  await expect(modular).toHaveAttribute('target', '_blank');
  await expect(page.locator('[data-project-preview="assessoria-3-0"] [data-project-visit]')).toHaveAttribute('href', 'https://www.assessoria30.com');
  await expect(page.locator('[data-project-preview="crm-assessoria"] [data-project-visit]')).toHaveAttribute('href', '/projectes/crm-assessoria');
});

test('reduced motion skips the intro and all Caliu dishes remain readable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('[data-logo-entrance]')).not.toBeVisible();
  const section = page.locator('#caliu-experience');
  await expect(section).toHaveAttribute('data-enhanced', 'false');
  const menu = section.locator('[data-menu-mode="embedded"]');
  await expect(menu.locator('[data-scene] h3')).toHaveCount(4);
  await menu.getByRole('button', { name: 'Brasa vermella' }).click();
  await expect(menu).toHaveAttribute('data-selected-dish', '3');
  await expect(menu.getByRole('heading', { name: 'Brasa vermella', exact: true })).toBeVisible();
});


test('logo fallback has independent depth layers and a prominent entrance action', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?gl=off&intro=1');
  const intro = page.locator('[data-logo-entrance]');
  await expect(intro).toBeVisible();
  await expect(intro).toHaveAttribute('data-glass-live', 'false');
  const notice = intro.getByRole('button', { name: 'Fes scroll per entrar' });
  const bounds = await notice.boundingBox();
  expect(bounds?.height).toBeGreaterThanOrEqual(70);
  const piece = intro.locator('[data-logo-piece="peak"]');
  await expect(piece.locator('svg')).toHaveCount(10);
  if (!isMobile) {
    await page.mouse.move(400, 300);
    await page.mouse.wheel(0, 330);
    await expect.poll(async () => Number(await intro.getAttribute('data-progress'))).toBeGreaterThan(.45);
    await expect.poll(() => piece.evaluate(el => getComputedStyle(el).transform)).toMatch(/^matrix3d/);
    await expect.poll(async () => Number(await intro.evaluate(el => (el as HTMLElement).style.getPropertyValue('--depth')))).toBeGreaterThan(.6);
    await expect.poll(() => piece.locator('svg').first().evaluate(el => getComputedStyle(el).transform)).toMatch(/^matrix3d/);
  }
  await page.keyboard.press('Escape');
  await expect(intro).not.toBeVisible();
});


test('logo is visible before hydration and never exposes the homepage while idle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  let release!: () => void;
  const hydration = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/_next/static/chunks/**', async route => {
    if (new URL(route.request().url()).pathname.endsWith('.js')) await hydration;
    await route.continue();
  });
  try {
    await page.goto('/?intro=1&gl=off', { waitUntil: 'commit' });
    const intro = page.locator('[data-logo-entrance]');
    await expect(page.locator('html')).toHaveAttribute('data-skytop-intro', 'prepaint');
    await expect(intro).toBeVisible();
    await expect(intro.getByRole('button', { name: 'Fes scroll per entrar' })).toBeVisible();
    await expect(page.locator('#immersive-ai')).toHaveCSS('visibility', 'hidden');
    release();
    await expect(page.locator('html')).toHaveAttribute('data-skytop-intro', 'active');
    await expect(intro).toHaveAttribute('open', '');
    await expect(intro).toHaveAttribute('data-glass-live', 'false');
    await expect(intro).toHaveAttribute('data-progress', '0.0000');
    await expect.poll(() => intro.evaluate(el => (el as HTMLElement).style.getPropertyValue('--veil'))).toBe('1');
    await intro.getByRole('button', { name: 'Fes scroll per entrar' }).click();
    await expect(intro).not.toBeVisible();
    await expect(page.locator('#immersive-ai')).toBeInViewport();
  } finally { release(); }
});

test('WebGL readiness does not replace the idle server-rendered logo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?intro=1&gl=force');
  const intro = page.locator('[data-logo-entrance]');
  await expect(intro).toBeVisible();
  await page.waitForTimeout(1400);
  await expect(intro).toHaveAttribute('data-glass-live', 'false');
  await expect(intro).toHaveAttribute('data-progress', '0.0000');
  await expect.poll(() => intro.evaluate(el => (el as HTMLElement).style.getPropertyValue('--veil'))).toBe('1');
});
