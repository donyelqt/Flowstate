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

test('draws a simple line divider between the sidebar and content', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try demo' }).click();
  await expect(page).toHaveURL(/\/overview$/);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();

  const layout = await page.evaluate(() => {
    const content = document.querySelector('.app-content');
    const sidebar = document.querySelector('.app-sidebar');
    if (!content || !sidebar) {
      throw new Error('App shell not found.');
    }

    const contentRect = content.getBoundingClientRect();
    const sidebarRect = sidebar.getBoundingClientRect();
    const sidebarStyle = getComputedStyle(sidebar);

    return {
      contentX: Math.round(contentRect.x),
      sidebarRight: Math.round(sidebarRect.right),
      sidebarBorderRightWidth: sidebarStyle.borderRightWidth,
      sidebarBorderRightStyle: sidebarStyle.borderRightStyle,
      sidebarBorderRightColor: sidebarStyle.borderRightColor,
      dividerBefore: getComputedStyle(content, '::before').content,
      dividerAfter: getComputedStyle(content, '::after').content,
    };
  });

  expect(layout.sidebarRight).toBe(280);
  expect(layout.contentX).toBe(layout.sidebarRight);
  expect(layout.sidebarBorderRightWidth).toBe('1px');
  expect(layout.sidebarBorderRightStyle).toBe('solid');
  expect(layout.sidebarBorderRightColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(layout.dividerBefore).toBe('none');
  expect(layout.dividerAfter).toBe('none');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const mobile = await page.evaluate(() => {
    const content = document.querySelector('.app-content');
    if (!content) {
      throw new Error('App content not found.');
    }

    return {
      contentX: Math.round(content.getBoundingClientRect().x),
      dividerBefore: getComputedStyle(content, '::before').content,
      dividerAfter: getComputedStyle(content, '::after').content,
    };
  });

  expect(mobile.contentX).toBe(0);
  expect(mobile.dividerBefore).toBe('none');
  expect(mobile.dividerAfter).toBe('none');
});

test('keeps heavy paper grain off the signed-in work surfaces', async ({ page }) => {
  await page.goto('/sign-in');
  const auth = await page.evaluate(() => {
    const panel = document.querySelector('.auth-panel');
    const intro = document.querySelector('.auth-intro');
    if (!panel || !intro) {
      throw new Error('Auth wall not found.');
    }

    return {
      panelBackground: getComputedStyle(panel).backgroundImage,
      introBackground: getComputedStyle(intro).backgroundImage,
    };
  });

  expect(auth.panelBackground).toBe('none');
  expect(auth.introBackground).toContain('0 0 0 .5 0');

  await page.goto('/');
  await page.getByRole('button', { name: 'Try demo' }).click();
  await expect(page).toHaveURL(/\/overview$/);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();

  const overview = await page.evaluate(() => {
    const styleOf = (selector: string, pseudo?: string) => {
      const element = document.querySelector(selector);
      if (!element) {
        throw new Error(`Missing element: ${selector}`);
      }

      return getComputedStyle(element, pseudo ?? null);
    };
    const rootStyle = getComputedStyle(document.documentElement);

    return {
      fullToken: rootStyle.getPropertyValue('--paper-texture'),
      quietToken: rootStyle.getPropertyValue('--paper-texture-quiet'),
      ground: ['.app-shell', '.app-sidebar', '.app-content'].map((selector) => ({
        selector,
        background: styleOf(selector).backgroundImage,
      })),
      panels: ['.today-pane', '.guide-pane'].map((selector) => ({
        selector,
        background: styleOf(selector).backgroundImage,
      })),
    };
  });

  expect(overview.fullToken).toContain('0 0 0 .5 0');
  expect(overview.fullToken).toContain('repeating-linear-gradient');
  expect(overview.quietToken).toContain('0 0 0 .14 0');
  expect(overview.quietToken).not.toContain('repeating-linear-gradient');

  for (const ground of overview.ground) {
    expect(ground.background, ground.selector).toContain('0 0 0 .14 0');
    expect(ground.background, ground.selector).not.toContain('0 0 0 .5 0');
  }
  for (const panel of overview.panels) {
    expect(panel.background, panel.selector).toBe('none');
  }

  await page.goto('/analytics');
  await expect(page.getByRole('heading', { name: 'Analytics' })).toBeVisible();
  const analyticsPanels = await page.evaluate(() =>
    ['.stat-card', '.chart-panel'].map((selector) => {
      const element = document.querySelector(selector);
      if (!element) {
        throw new Error(`Missing element: ${selector}`);
      }

      return { selector, background: getComputedStyle(element).backgroundImage };
    }),
  );

  for (const panel of analyticsPanels) {
    expect(panel.background, panel.selector).toBe('none');
  }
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

test('opens the command palette with cmd+k and jumps to a page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Try demo' }).click();
  await expect(page).toHaveURL(/\/overview$/);

  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();

  await page.getByRole('combobox', { name: 'Search commands' }).fill('analytics');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/analytics$/);
});
