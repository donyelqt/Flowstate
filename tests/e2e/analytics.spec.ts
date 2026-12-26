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

async function createGoal(page: Page, title: string) {
  await page.goto('/goals/new');
  await page.getByLabel('Title').fill(title);
  await page.getByRole('button', { name: 'Create goal' }).click();
  await expect(page).toHaveURL(/\/goals$/);

  const href = await page.getByRole('link', { name: title }).first().getAttribute('href');

  return href?.split('/').pop() ?? '';
}

async function createTask(
  page: Page,
  goalId: string,
  title: string,
  priority: 'high' | 'medium' | 'low',
  dueDate: string,
) {
  await page.goto(`/tasks/new?goalId=${goalId}`);
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Priority').selectOption(priority);
  await page.getByLabel('Due date').fill(dueDate);
  await page.getByRole('button', { name: 'Create task' }).click();
  await expect(page).toHaveURL(/\/tasks$/);
  await expect(page.locator('.task-row').filter({ hasText: title })).toBeVisible();
}

async function expectStat(page: Page, label: string, value: string) {
  await expect(
    page.locator('.stat-card').filter({ hasText: label }).getByText(value, { exact: true }),
  ).toBeVisible();
}

test('shows dashboard counts and both trend windows', async ({ page }) => {
  await signUp(page, 'Margaret Hamilton');
  const goalId = await createGoal(page, `Land ${randomUUID()}`);

  await createTask(page, goalId, 'First task', 'high', new Date().toISOString().slice(0, 10));
  await createTask(page, goalId, 'Second task', 'medium', new Date().toISOString().slice(0, 10));
  await createTask(page, goalId, 'Third task', 'low', new Date().toISOString().slice(0, 10));

  await page.goto('/tasks');
  const first = page.locator('.task-row').filter({ hasText: 'First task' });
  const second = page.locator('.task-row').filter({ hasText: 'Second task' });
  const firstToggle = first.getByRole('checkbox');
  const secondToggle = second.getByRole('checkbox');
  await firstToggle.click();
  await expect(first).toContainText('Complete');
  await expect(firstToggle).toBeChecked();
  await secondToggle.click();
  await expect(second).toContainText('Complete');
  await expect(secondToggle).toBeChecked();

  await page.goto('/analytics');
  await expectStat(page, 'Total goals', '1');
  await expectStat(page, 'Total tasks', '3');
  await expectStat(page, 'Completed tasks', '2');
  await expectStat(page, 'Completion rate', '67%');
  await expect(page.getByRole('heading', { name: 'Last 7 days' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Last 30 days' })).toBeVisible();
});