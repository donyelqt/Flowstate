import { randomUUID } from 'node:crypto';

import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'FlowstateTest123!';

async function signUp(page: Page, name: string) {
  const email = `flowstate.e2e.${randomUUID()}@example.com`;

  await page.goto('/sign-up');
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/$/);
}

test('shows an actionable empty state on tasks, goals, and the daily plan', async ({ page }) => {
  await signUp(page, 'Katherine Johnson');

  await page.goto('/tasks');
  await expect(page.getByRole('heading', { name: 'No tasks in this view.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Create a task' })).toHaveAttribute(
    'href',
    '/tasks/new',
  );

  await page.goto('/goals');
  await expect(page.getByRole('heading', { name: 'No goals yet.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Create a goal' })).toHaveAttribute(
    'href',
    '/goals/new',
  );

  await page.goto('/daily');
  await expect(page.getByRole('heading', { name: 'Your day is clear.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Create a task' })).toHaveAttribute(
    'href',
    '/tasks/new',
  );
});