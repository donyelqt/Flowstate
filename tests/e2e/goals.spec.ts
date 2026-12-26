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

  return email;
}

async function createGoal(
  page: Page,
  title: string,
  description: string,
  deadline: string,
) {
  await page.goto('/goals/new');
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Description').fill(description);
  await page.getByLabel('Deadline').fill(deadline);
  await page.getByRole('button', { name: 'Create goal' }).click();
  await expect(page).toHaveURL(/\/goals$/);
  await expect(page.getByRole('link', { name: title })).toBeVisible();

  const href = await page.getByRole('link', { name: title }).first().getAttribute('href');

  return href?.split('/').pop() ?? '';
}

test('creates a goal, adds and completes a milestone, and filters by status', async ({ page }) => {
  const title = `Launch ${randomUUID()}`;
  await signUp(page, 'Ada Lovelace');

  const goalId = await createGoal(page, title, 'Ship the first version', '2027-01-31');
  await expect(page.getByRole('link', { name: title })).toBeVisible();

  await page.goto(`/goals/${goalId}`);
  await page.getByLabel('Add milestone').fill('Publish the page');
  await page.getByRole('button', { name: 'Add milestone' }).click();

  const milestone = page.locator('.milestone-row').filter({ hasText: 'Publish the page' });
  await expect(milestone).toBeVisible();
  const milestoneCheckbox = milestone.getByRole('checkbox');
  await milestoneCheckbox.click();
  await expect(milestoneCheckbox).toBeChecked();
  await expect(milestone).toContainText('Complete');

  await page.getByRole('button', { name: 'Mark complete' }).click();
  await expect(page.getByText('completed', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reopen goal' })).toBeVisible();

  await page.goto('/goals');
  await page.getByRole('link', { name: 'Completed' }).click();
  await expect(page.getByRole('link', { name: title })).toBeVisible();
});

test('shows a recoverable error for an unknown goal', async ({ page }) => {
  await signUp(page, 'Grace Hopper');
  await page.goto('/goals/not-a-uuid');

  await expect(page.getByRole('heading', { level: 1, name: 'Goal unavailable' })).toBeVisible();
  await expect(
    page.getByRole('alert').filter({ hasText: 'This goal could not load.' }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'View all goals' }).click();
  await expect(page).toHaveURL(/\/goals$/);
});