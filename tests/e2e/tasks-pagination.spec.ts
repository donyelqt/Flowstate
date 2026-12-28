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

async function createGoal(page: Page, title: string) {
  await page.goto('/goals/new');
  await page.getByLabel('Title').fill(title);
  await page.getByRole('button', { name: 'Create goal' }).click();
  await expect(page).toHaveURL(/\/goals$/);

  const href = await page.getByRole('link', { name: title }).first().getAttribute('href');

  return href?.split('/').pop() ?? '';
}

async function createTask(page: Page, goalId: string, title: string) {
  await page.goto(`/tasks/new?goalId=${goalId}`);
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Priority').selectOption('medium');
  await page.getByLabel('Due date').fill(new Date().toISOString().slice(0, 10));
  await page.getByRole('button', { name: 'Create task' }).click();
  await expect(page).toHaveURL(/\/tasks$/);
}

test('pages the task list at fifty rows', async ({ page }) => {
  await signUp(page, 'Grace Hopper');
  const goalId = await createGoal(page, `Page ${randomUUID()}`);

  for (let index = 1; index <= 55; index += 1) {
    await createTask(page, goalId, `Task ${String(index).padStart(2, '0')}`);
  }

  await page.goto('/tasks');
  await expect(page.getByText('55 tasks in view.')).toBeVisible();
  await expect(page.getByText('Showing 1-50 of 55')).toBeVisible();
  await expect(page.locator('.task-row')).toHaveCount(50);
  await expect(page.getByRole('link', { name: 'Next' })).toBeVisible();

  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByText('Showing 51-55 of 55')).toBeVisible();
  await expect(page.locator('.task-row')).toHaveCount(5);
  await expect(page.locator('.task-row').first()).toContainText('Task 05');
  await expect(page.locator('.task-row').last()).toContainText('Task 01');
  await expect(page.getByRole('link', { name: 'Previous' })).toBeVisible();
});
