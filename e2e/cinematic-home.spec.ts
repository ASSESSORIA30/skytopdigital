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

test('Caliu expands, displays four real in-flow scenes and links to the original menu', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('skytop-entrance-v2', '1'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const section = page.locator('#caliu-experience');
  await expect(section).toHaveAttribute('data-enhanced', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#immersive-ai')).toHaveAttribute('data-gate', 'open');
  const scenes = section.locator('[data-caliu-scene]');
  await expect(scenes).toHaveCount(4);
  const viewportWidth = await page.evaluate(() => document.documentElement.clientWidth);
  for (let i = 0; i < 4; i++) {
    const scene = scenes.nth(i);
    const slide = section.locator('[data-caliu-slide]').nth(i);
    await slide.evaluate((el, index) => window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top + (index === 0 ? innerHeight * .26 : 0), behavior: 'instant' }), i);
    await expect(scene).toBeInViewport({ ratio: .55 });
    if (i === 0) await expect(section).toHaveAttribute('data-fullscreen', 'true');
    const burger = scene.locator('img[src*="/burger-"]');
    await expect(burger).toBeVisible();
    await expect.poll(() => burger.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const imageBox = await burger.boundingBox();
    expect(imageBox?.width ?? 0).toBeGreaterThan(85);
    expect(imageBox?.height ?? 0).toBeGreaterThan(85);
    const sceneBox = await scene.boundingBox();
    expect((sceneBox?.width ?? 0)).toBeGreaterThanOrEqual(viewportWidth - 4);
    await expect(scene.getByRole('link', { name: /Obre la carta de Caliu:/ })).toHaveAttribute('href', '/carta');
  }
  await section.evaluate(el => window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().bottom + 150, behavior: 'instant' }));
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
  await expect(section.getByRole('heading', { level: 3 })).toHaveCount(4);
  await expect(section.locator('[aria-hidden="true"][data-caliu-scene]')).toHaveCount(0);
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
