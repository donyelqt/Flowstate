import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ mode: 'serial' });

async function signIn(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try demo' }).click();
  await expect(page).toHaveURL(/\/overview$/);
}

test('saves the account name and persists it across a reload', async ({ page }) => {
  await signIn(page);
  await page.goto('/settings');

  const nav = page.getByRole('navigation', { name: 'Settings sections' });
  const name = page.getByLabel('Name');

  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(nav.getByRole('button', { name: 'Account' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  expect(await name.inputValue()).not.toBe('');

  const original = await name.inputValue();
  const next = 'Index Test';

  try {
    await name.fill(next);
    await expect(page.getByRole('button', { name: 'Save changes' })).toBeEnabled();

    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByRole('status')).toHaveText('Saved changes.');

    await nav.getByRole('button', { name: 'Appearance' }).click();
    await expect(nav.getByRole('button', { name: 'Appearance' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(page.getByRole('button', { name: 'Dark' })).toBeVisible();

    await nav.getByRole('button', { name: 'Account' }).click();
    await expect(name).toHaveValue(next);

    await page.reload();
    await expect(page.getByLabel('Name')).toHaveValue(next);
  } finally {
    await page.goto('/settings');
    await page.getByLabel('Name').fill(original);
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByRole('status')).toHaveText('Saved changes.');
  }
});

test('collapses the sidebar to icons on desktop and restores it', async ({ page }) => {
  await signIn(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/settings');

  const sidebar = page.locator('.app-sidebar');
  const content = page.locator('.app-content');

  await expect(sidebar).toHaveCSS('width', '280px');
  await expect(content).toHaveCSS('margin-left', '280px');

  await page.getByRole('button', { name: 'Collapse sidebar' }).click();

  await expect(sidebar).toHaveCSS('width', '72px');
  await expect(content).toHaveCSS('margin-left', '72px');
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  await expect(
    page.locator('.sidebar-link').first().getByText('Overview', { exact: true }),
  ).toBeHidden();

  await page.getByRole('button', { name: 'Expand sidebar' }).click();

  await expect(sidebar).toHaveCSS('width', '280px');
  await expect(content).toHaveCSS('margin-left', '280px');
});

test('keeps the mobile drawer and hides the desktop collapse control', async ({ page }) => {
  await signIn(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings');

  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toBeHidden();

  const nav = page.getByRole('navigation', { name: 'Settings sections' });
  await nav.getByRole('button', { name: 'Appearance' }).click();
  await expect(nav.getByRole('button', { name: 'Appearance' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(page.getByRole('button', { name: 'Dark' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Light' })).toBeVisible();

  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.locator('.app-sidebar')).toHaveClass(/is-open/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.app-sidebar')).not.toHaveClass(/is-open/);
});
