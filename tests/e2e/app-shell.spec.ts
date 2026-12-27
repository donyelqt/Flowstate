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

test('draws a page rail between the sidebar and content', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try demo' }).click();
  await expect(page).toHaveURL(/\/overview$/);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();

  const rail = await page.evaluate(() => {
    const content = document.querySelector('.app-content');
    const sidebar = document.querySelector('.app-sidebar');
    if (!content || !sidebar) {
      throw new Error('App shell not found.');
    }

    const contentRect = content.getBoundingClientRect();
    const sidebarRect = sidebar.getBoundingClientRect();
    const railStyle = getComputedStyle(content, '::before');
    const labelStyle = getComputedStyle(content, '::after');

    return {
      contentX: Math.round(contentRect.x),
      sidebarRight: Math.round(sidebarRect.right),
      railPosition: railStyle.position,
      railDisplay: railStyle.display,
      railLeft: railStyle.left,
      railWidth: railStyle.width,
      label: labelStyle.content,
      labelWritingMode: labelStyle.writingMode,
      labelTransform: labelStyle.transform,
    };
  });

  expect(rail.railPosition).toBe('fixed');
  expect(rail.railDisplay).not.toBe('none');
  expect(rail.railLeft).toBe('280px');
  expect(rail.railWidth).toBe('32px');
  expect(rail.contentX).toBe(rail.sidebarRight + 32);
  expect(rail.label).toContain('Overview');
  expect(rail.labelWritingMode).toBe('vertical-rl');
  expect(rail.labelTransform).not.toBe('none');

  await page.goto('/analytics');
  await expect(page.getByRole('heading', { name: 'Analytics' })).toBeVisible();
  const analyticsLabel = await page.evaluate(() => {
    const content = document.querySelector('.app-content');
    if (!content) {
      throw new Error('App content not found.');
    }

    return getComputedStyle(content, '::after').content;
  });
  expect(analyticsLabel).toContain('Analytics');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const mobile = await page.evaluate(() => {
    const content = document.querySelector('.app-content');
    if (!content) {
      throw new Error('App content not found.');
    }

    return {
      contentX: Math.round(content.getBoundingClientRect().x),
      railDisplay: getComputedStyle(content, '::before').display,
    };
  });

  expect(mobile.contentX).toBe(0);
  expect(mobile.railDisplay).toBe('none');
});

test('keeps screen-reader tables inside the analytics document', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try demo' }).click();
  await expect(page).toHaveURL(/\/overview$/);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/analytics');
  await expect(page.getByRole('heading', { name: 'Analytics' })).toBeVisible();
  await expect(page.locator('table.sr-only')).toHaveCount(2);

  const metrics = await page.evaluate(() => {
    const shell = document.querySelector('.app-shell');
    if (!shell) {
      throw new Error('App shell not found.');
    }

    const stack = document.elementsFromPoint(Math.round(innerWidth / 2), innerHeight - 1).map(
      (element) => (typeof element.className === 'string' ? element.className : ''),
    );

    return {
      documentHeight: document.documentElement.scrollHeight,
      shellHeight: Math.round(shell.getBoundingClientRect().height),
      stack,
    };
  });

  expect(metrics.documentHeight).toBe(metrics.shellHeight);
  expect(metrics.stack).toContain('app-shell');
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
