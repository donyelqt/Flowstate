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
