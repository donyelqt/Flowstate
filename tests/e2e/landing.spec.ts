import { expect, test } from '@playwright/test';

test('landing page states the value proposition and links to auth', async ({ page }) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', { level: 1, name: /Turn goals into milestones/ }),
  ).toBeVisible();
  await expect(
    page.getByText(
      'Flowstate keeps one traceable chain from goal to milestone to task to daily plan.',
    ),
  ).toBeVisible();

  const hero = page.locator('.landing-hero');

  await expect(hero).not.toContainText('Personal execution system');
  await expect(hero.getByRole('link', { name: 'Create account' })).toHaveAttribute(
    'href',
    '/sign-up',
  );
  await expect(hero.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');

  const banner = page.getByRole('banner');
  await expect(banner.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
  await expect(banner.getByRole('link', { name: 'Create account' })).toHaveAttribute(
    'href',
    '/sign-up',
  );
  await expect(banner.getByRole('link', { name: 'Overview' })).toHaveAttribute('href', '/overview');
});

test('signed-in visitors can reach Overview from the landing navigation', async ({ page }) => {
  const email = `flowstate.landing.${Date.now()}@example.com`;

  await page.goto('/sign-up');
  await page.getByLabel('Name').fill('Katherine Johnson');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('FlowstateTest123!');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole('banner').getByRole('link', { name: 'Overview' }).click();
  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Flowstate' })).toBeVisible();
});

test('serves the Flowstate SVG favicon', async ({ page, request }) => {
  await page.goto('/');

  const icon = page.locator('link[rel="icon"]');
  await expect(icon).toHaveCount(1);
  await expect(icon).toHaveAttribute('type', 'image/svg+xml');
  await expect(icon).toHaveAttribute('href', /\/icon\.svg/);

  const response = await request.get('/icon.svg');
  expect(response.ok()).toBe(true);
  expect(response.headers()['content-type']).toContain('image/svg+xml');
  expect(await response.text()).toContain('viewBox="0 0 32 32"');
});

test('landing stays within the viewport on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(
    page.getByRole('heading', { level: 1, name: /Turn goals into milestones/ }),
  ).toBeVisible();
  await expect(page.locator('.landing-hero .btn-primary')).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );

  expect(overflow).toBeLessThanOrEqual(0);
});

test('landing reveals the cinematic story chapters and real captures', async ({ page }) => {
  await page.goto('/');

  await expect(page.locator('#day')).toBeVisible();
  await expect(page.locator('[data-film-beat]')).toHaveCount(3);
  await expect(page.getByRole('heading', { name: 'The path stays visible.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Start with one goal.' })).toBeVisible();

  const images = page.locator('.landing-film-frame img, .landing-manifesto-media img');
  await expect(images).toHaveCount(4);

  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0),
      )
      .toBe(true);
  }
});

test('cinema chapter stacks its beats on mobile without pinning', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  await expect(page.locator('#day')).not.toHaveClass(/is-cinema/);

  const beats = page.locator('[data-film-beat]');
  await expect(beats).toHaveCount(3);

  for (let index = 0; index < 3; index += 1) {
    await expect(beats.nth(index)).toBeVisible();
    expect(await beats.nth(index).evaluate((element) => getComputedStyle(element).position)).toBe(
      'static',
    );
  }
});

test('cinema chapter pins and advances its beats on desktop', async ({ page }) => {
  await page.goto('/');

  const filmTop = await page
    .locator('#day')
    .evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
  const stage = page.locator('.landing-film-stage');

  await page.evaluate((y) => window.scrollTo(0, y), filmTop + 900);
  await page.waitForTimeout(1400);
  await expect(page.locator('[data-film-count]')).toHaveText('01 / 03');
  await expect(stage).toHaveCSS('position', 'sticky');

  await page.evaluate((y) => window.scrollTo(0, y), filmTop + 1900);
  await page.waitForTimeout(1400);
  await expect(page.locator('[data-film-count]')).toHaveText('02 / 03');

  await page.evaluate((y) => window.scrollTo(0, y), filmTop + 3000);
  await page.waitForTimeout(1400);
  await expect(page.locator('[data-film-count]')).toHaveText('03 / 03');
});

test('reduced motion keeps the full film visible without pinning', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  await expect(page.locator('#day')).not.toHaveClass(/is-cinema/);

  const beats = page.locator('[data-film-beat]');
  await expect(beats).toHaveCount(3);
  await expect(beats.nth(2)).toBeVisible();
  expect(await beats.nth(2).evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
});

test('closing section links to the public entry points', async ({ page }) => {
  await page.goto('/');

  const closing = page.locator('#start');
  await closing.scrollIntoViewIfNeeded();
  await expect(closing.getByRole('link', { name: 'Create account' })).toBeVisible();
  await expect(closing.getByRole('link', { name: 'Create account' })).toHaveAttribute(
    'href',
    '/sign-up',
  );
  await expect(closing.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in');
  await expect(closing.getByRole('button', { name: 'Open demo' })).toBeVisible();
});

test('landing stays within the viewport at small widths', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto('/');

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );

  expect(overflow).toBeLessThanOrEqual(0);
});
