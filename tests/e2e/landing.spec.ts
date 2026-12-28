import { expect, test, type Page } from '@playwright/test';

async function hasDayStory(page: Page) {
  return (await page.locator('.story-day').count()) > 0;
}

async function readDayTrackX(page: Page) {
  return page
    .locator('.day-track')
    .evaluate((element) =>
      Math.round(new DOMMatrixReadOnly(getComputedStyle(element).transform).e),
    );
}

async function readDayTrackTargetX(page: Page, progress: number) {
  const width = await page.evaluate(() => window.innerWidth);

  return -Math.round(width * 2 * progress);
}

async function expectDayTrackAt(page: Page, progress: number) {
  const target = await readDayTrackTargetX(page, progress);

  await expect
    .poll(async () => Math.abs((await readDayTrackX(page)) - target), { timeout: 3000 })
    .toBeLessThanOrEqual(2);
}

async function scrollDayPin(page: Page, progress: number) {
  await page.evaluate((value) => {
    const pin = document.querySelector<HTMLElement>('.day-pin');

    if (!pin) {
      throw new Error('Missing .day-pin');
    }

    const top = pin.getBoundingClientRect().top + window.scrollY;

    window.scrollTo(0, top + pin.offsetHeight * value);
  }, progress);
}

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

test('landing reveals the story chapters and real captures', async ({ page }) => {
  await page.goto('/');

  if (await hasDayStory(page)) {
    await expect(page.locator('.story-day')).toBeVisible();

    const panels = page.locator('.day-panel');
    await expect(panels).toHaveCount(3);
    await expect(panels.nth(0).getByRole('heading', { name: 'Plan the day.' })).toBeVisible();
    await expect(panels.nth(1).getByRole('heading', { name: 'Protect the focus.' })).toBeVisible();
    await expect(panels.nth(2).getByRole('heading', { name: 'Close the loop.' })).toBeVisible();
  } else {
    await expect(page.locator('#day')).toBeVisible();
    await expect(page.locator('[data-film-beat]')).toHaveCount(3);
  }

  await expect(page.getByRole('heading', { name: 'The path stays visible.' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Start with one goal.' })).toBeVisible();

  const images = page.locator(
    '.day-media img, .landing-film-frame img, .landing-manifesto-media img',
  );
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

test('story stacks its chapters on mobile without pinning', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  if (await hasDayStory(page)) {
    await expect(page.locator('.day-viewport')).toHaveCSS('position', 'relative');
    await expect(page.locator('.day-hud')).toHaveCSS('display', 'none');

    const panels = page.locator('.day-panel');
    await expect(panels).toHaveCount(3);

    for (let index = 0; index < 3; index += 1) {
      await expect(panels.nth(index)).toBeVisible();
      expect(
        await panels.nth(index).evaluate((element) => getComputedStyle(element).position),
      ).toBe('static');
    }

    return;
  }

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

test('story pins and advances its chapters on desktop', async ({ page }) => {
  await page.goto('/');

  if (await hasDayStory(page)) {
    await expect(page.locator('.day-viewport')).toHaveCSS('position', 'sticky');
    await expect(page.locator('.day-hud-count')).toHaveText('01 / 03');
    await expect.poll(() => readDayTrackX(page)).toBe(0);

    await scrollDayPin(page, 0.15);
    await expect(page.locator('.day-hud-count')).toHaveText('01 / 03');
    await expectDayTrackAt(page, 0.15);

    await scrollDayPin(page, 0.5);
    await expect(page.locator('.day-hud-count')).toHaveText('02 / 03');
    await expectDayTrackAt(page, 0.5);

    await scrollDayPin(page, 0.85);
    await expect(page.locator('.day-hud-count')).toHaveText('03 / 03');
    await expectDayTrackAt(page, 0.85);

    return;
  }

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

test('reduced motion keeps the full story visible without pinning', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  if (await hasDayStory(page)) {
    await expect(page.locator('.story-day')).toBeVisible();
    await expect(page.locator('.day-viewport')).toHaveCSS('position', 'relative');
    await expect(page.locator('.day-hud')).toHaveCSS('display', 'none');

    const panels = page.locator('.day-panel');
    await expect(panels).toHaveCount(3);
    await expect(panels.nth(2)).toBeVisible();
    expect(await panels.nth(2).evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
  } else {
    await expect(page.locator('#day')).not.toHaveClass(/is-cinema/);
    await expect(page.locator('html')).not.toHaveClass(/lenis/);

    const beats = page.locator('[data-film-beat]');
    await expect(beats).toHaveCount(3);
    await expect(beats.nth(2)).toBeVisible();
    expect(await beats.nth(2).evaluate((element) => getComputedStyle(element).opacity)).toBe('1');
  }
});

test('desktop hero enters before the user scrolls', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(2200);

  const headingClip = await page
    .locator('.landing-copy h1')
    .evaluate((element) => getComputedStyle(element).clipPath);

  expect(headingClip).not.toContain('100%');

  for (const selector of [
    '.landing-goal',
    '.landing-stack .landing-tab',
    '.landing-today',
    '.landing-next',
  ]) {
    const opacity = await page.locator(selector).first().evaluate(
      (element) => Number(getComputedStyle(element).opacity),
    );

    expect(opacity).toBeGreaterThan(0.99);
  }
});

test('workflow rail and cards animate into place on desktop', async ({ page }) => {
  await page.goto('/');
  await page.locator('.landing-chain-board').scrollIntoViewIfNeeded();
  await expect
    .poll(
      () =>
        page.locator('.landing-chain-rail').evaluate((element) => {
          return new DOMMatrixReadOnly(getComputedStyle(element).transform).a;
        }),
      { timeout: 3000 },
    )
    .toBeGreaterThan(0.999);

  await expect
    .poll(
      () =>
        page.locator('.landing-chain-item').evaluateAll((elements) =>
          elements.every((element) => Number(getComputedStyle(element).opacity) > 0.99),
        ),
      { timeout: 3000 },
    )
    .toBe(true);
});

test('mobile gets authored section motion without pinning', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForTimeout(1600);

  await expect(page.locator('html')).not.toHaveClass(/lenis/);

  expect(
    Number(
      await page.locator('.landing-stack .landing-tab').first().evaluate(
        (element) => getComputedStyle(element).opacity,
      ),
    ),
  ).toBeGreaterThan(0.99);

  await page.locator('.landing-chain-board').scrollIntoViewIfNeeded();
  await expect
    .poll(
      () =>
        page.locator('.landing-chain-rail').evaluate((element) => {
          return new DOMMatrixReadOnly(getComputedStyle(element).transform).a;
        }),
      { timeout: 3000 },
    )
    .toBeGreaterThan(0.999);

  await page.locator('.landing-manifesto').scrollIntoViewIfNeeded();
  await expect
    .poll(
      () =>
        page.locator('.landing-manifesto-figure').evaluate((element) => {
          return !getComputedStyle(element).clipPath.includes('100%');
        }),
      { timeout: 3000 },
    )
    .toBe(true);
});

test('desktop to mobile restores the stacked story and split text', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  if (await hasDayStory(page)) {
    await scrollDayPin(page, 0.5);
    await expect(page.locator('.day-hud-count')).toHaveText('02 / 03');
    await expectDayTrackAt(page, 0.5);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1800);

    await expect(page.locator('.day-viewport')).toHaveCSS('position', 'relative');
    await expect(page.locator('.day-hud')).toHaveCSS('display', 'none');
    await expect.poll(() => readDayTrackX(page), { timeout: 3000 }).toBe(0);
    await expect(page.locator('.day-hud-count')).toHaveText('01 / 03');
    await expect(page.locator('html')).not.toHaveClass(/lenis/);

    const panels = page.locator('.day-panel');
    await expect(panels).toHaveCount(3);

    for (let index = 0; index < 3; index += 1) {
      await expect(panels.nth(index)).toBeVisible();
      expect(
        await panels.nth(index).evaluate((element) => getComputedStyle(element).position),
      ).toBe('static');
    }

    expect(
      await panels.evaluateAll((elements) =>
        elements.map((element) => Math.round(element.getBoundingClientRect().left)),
      ),
    ).toEqual([0, 0, 0]);
  } else {
    const filmTop = await page
      .locator('#day')
      .evaluate((element) => element.getBoundingClientRect().top + window.scrollY);

    await page.evaluate((y) => window.scrollTo(0, y), filmTop + 1900);
    await page.waitForTimeout(1600);
    await expect(page.locator('[data-film-count]')).toHaveText('02 / 03');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(1800);

    await expect(page.locator('#day')).not.toHaveClass(/is-cinema/);
    await expect(page.locator('[data-film-count]')).toHaveText('01 / 03');
    await expect(page.locator('html')).not.toHaveClass(/lenis/);

    const beats = page.locator('[data-film-beat]');

    for (let index = 0; index < 3; index += 1) {
      await expect(beats.nth(index)).toBeVisible();
      expect(
        await beats.nth(index).evaluate((element) => {
          const style = getComputedStyle(element);
          return {
            opacity: style.opacity,
            position: style.position,
            inlineOpacity: element.style.opacity,
            inlineTransform: element.style.transform,
          };
        }),
      ).toMatchObject({ opacity: '1', position: 'static', inlineOpacity: '', inlineTransform: '' });
    }
  }

  expect(await page.locator('.landing-manifesto h2[data-motion-split]').count()).toBe(0);
  expect(await page.locator('.landing-manifesto h2').innerText()).toContain(
    'The path stays visible.',
  );
});

test('mobile to desktop rebuilds the pinned story and split text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForTimeout(1200);

  if (await hasDayStory(page)) {
    await expect(page.locator('.day-viewport')).toHaveCSS('position', 'relative');
    await expect(page.locator('.day-hud')).toHaveCSS('display', 'none');

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(1900);

    await expect(page.locator('.day-viewport')).toHaveCSS('position', 'sticky');
    await expect(page.locator('.day-hud')).toHaveCSS('display', 'flex');
    await expect(page.locator('.day-hud-count')).toHaveText('01 / 03');
    await expect(page.locator('html')).toHaveClass(/lenis/);

    await scrollDayPin(page, 0.5);
    await expect(page.locator('.day-hud-count')).toHaveText('02 / 03');
    await expectDayTrackAt(page, 0.5);
  } else {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(1900);

    await expect(page.locator('#day')).toHaveClass(/is-cinema/);
    await expect(page.locator('.landing-film-stage')).toHaveCSS('position', 'sticky');
    await expect(page.locator('[data-film-count]')).toHaveText('01 / 03');
    await expect(page.locator('html')).toHaveClass(/lenis/);
  }

  expect(await page.locator('.landing-manifesto h2[data-motion-split]').count()).toBe(1);
});

test('reduced motion removes the day pin and hides story chrome', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  if (await hasDayStory(page)) {
    await expect(page.locator('.story-day')).toBeVisible();
    await expect(page.locator('.day-viewport')).toHaveCSS('position', 'relative');
    await expect(page.locator('.day-hud')).toHaveCSS('display', 'none');
    await expect(page.locator('.day-progress')).toHaveCSS('display', 'none');
    await expect(page.locator('html')).not.toHaveClass(/lenis/);
    await expect.poll(() => readDayTrackX(page)).toBe(0);

    const panels = page.locator('.day-panel');
    await expect(panels).toHaveCount(3);

    for (let index = 0; index < 3; index += 1) {
      await expect(panels.nth(index)).toBeVisible();
      expect(
        await panels.nth(index).evaluate((element) => getComputedStyle(element).position),
      ).toBe('static');
    }

    return;
  }

  await expect(page.locator('#day')).not.toHaveClass(/is-cinema/);
  await expect(page.locator('#day')).toHaveCSS('min-height', '0px');
  await expect(page.locator('html')).not.toHaveClass(/lenis/);

  const beats = page.locator('[data-film-beat]');

  for (let index = 0; index < 3; index += 1) {
    await expect(beats.nth(index)).toBeVisible();
    expect(await beats.nth(index).evaluate((element) => getComputedStyle(element).opacity)).toBe(
      '1',
    );
  }
});

test('story ink panel uses paper text on the ink field', async ({ page }) => {
  await page.goto('/');

  if (await hasDayStory(page)) {
    const inkPanel = page.locator('.day-panel--ink');
    await expect(inkPanel).toHaveCount(1);
    await expect(inkPanel).toHaveCSS('color', 'rgb(242, 243, 241)');
    await expect(inkPanel).toHaveCSS('background-color', 'rgb(23, 33, 38)');
    return;
  }

  await expect(page.locator('.landing-film-intro h2')).toHaveCSS(
    'color',
    'rgb(231, 226, 214)',
  );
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
