import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

const PASSWORD = 'FlowstateTest123!';

const protectedPaths = ['/overview', '/goals', '/tasks', '/daily', '/analytics'];

test('unauthenticated visitors are redirected from protected routes', async ({ page }) => {
  for (const path of protectedPaths) {
    await page.goto(path);

    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome back.' })).toBeVisible();
  }
});

test('invalid session cookies are rejected by the protected layout', async ({ page, context }) => {
  await context.addCookies([
    {
      name: 'better-auth.session_token',
      value: 'invalid-session-token',
      url: 'http://127.0.0.1:3000',
    },
  ]);

  await page.goto('/overview');

  await expect(page).toHaveURL(/\/sign-in$/);
});

test('signed-in visitors can open protected routes', async ({ page }) => {
  const email = `flowstate.protected.${randomUUID()}@example.com`;

  await page.goto('/sign-up');
  await page.getByLabel('Name').fill('Grace Hopper');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/$/);

  await page.goto('/overview');

  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Flowstate' })).toBeVisible();
  await expect(
    page.getByText('Turn goals into milestones, tasks, and a daily plan.'),
  ).toBeVisible();
});
