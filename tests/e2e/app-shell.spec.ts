import { expect, test } from '@playwright/test';

test('signed-in app uses the sidebar and a closable mobile drawer', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try demo' }).click();
  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Flowstate' })).toBeVisible();

  await page.setViewportSize({ width: 1440, height: 900 });

  await expect(page.getByRole('link', { name: 'Overview' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('link', { name: 'Daily plan', exact: true })).toHaveAttribute(
    'href',
    '/daily',
  );
  await expect(page.getByRole('link', { name: 'Goals', exact: true })).toHaveAttribute(
    'href',
    '/goals',
  );
  await expect(page.getByRole('link', { name: 'Tasks', exact: true })).toHaveAttribute(
    'href',
    '/tasks',
  );
  await expect(page.getByRole('link', { name: 'Analytics', exact: true })).toHaveAttribute(
    'href',
    '/analytics',
  );
  await expect(page.getByRole('link', { name: 'New goal', exact: true })).toHaveAttribute(
    'href',
    '/goals/new',
  );
  await expect(page.getByRole('link', { name: 'New task', exact: true })).toHaveAttribute(
    'href',
    '/tasks/new',
  );

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();

  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();

  const sidebar = page.locator('.app-sidebar');
  await expect(sidebar).toHaveClass(/is-open/);
  await expect(page.getByRole('button', { name: 'Close menu' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(sidebar).not.toHaveClass(/is-open/);
  await expect(menu).toBeFocused();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/overview');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
});

test('marks a nested goal route as current', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try demo' }).click();
  await expect(page).toHaveURL(/\/overview$/);

  await page.getByRole('link', { name: 'Goals', exact: true }).click();
  await expect(page).toHaveURL(/\/goals$/);

  const goalLink = page.locator('.goal-card-head h2 a').first();
  await expect(goalLink).toBeVisible();
  await goalLink.click();
  await expect(page).toHaveURL(/\/goals\/[^/]+$/);

  await expect(page.getByRole('link', { name: 'Goals', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
});
