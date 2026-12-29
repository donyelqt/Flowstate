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

function isoDate(offsetDays: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

test('creates a task under a milestone, toggles it, and filters by status', async ({ page }) => {
  await signUp(page, 'Alan Turing');
  const goalId = await createGoal(page, `Release ${randomUUID()}`);

  await page.goto(`/goals/${goalId}`);
  await page.getByLabel('Add milestone').fill('Ship it');
  await page.getByRole('button', { name: 'Add milestone' }).click();
  await expect(page.locator('.milestone-row').filter({ hasText: 'Ship it' })).toBeVisible();

  await page.locator('.page-actions').getByRole('link', { name: 'Add task' }).click();
  await expect(page).toHaveURL(new RegExp(`/tasks/new\\?goalId=${goalId}`));
  await expect(page.locator('#task-goal')).toHaveValue(goalId);
  await expect(page.getByLabel('Milestone')).toContainText('Ship it');
  await page.getByLabel('Title').fill('Write the release notes');
  await page.getByLabel('Milestone').selectOption({ label: 'Ship it' });
  await page.getByLabel('Priority').selectOption({ label: 'High' });
  await page.getByLabel('Due date').fill(isoDate(0));
  await page.getByRole('button', { name: 'Create task' }).click();
  await expect(page).toHaveURL(/\/tasks$/);

  const row = page.locator('.task-row').filter({ hasText: 'Write the release notes' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('High');
  const toggle = row.getByRole('checkbox');
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(row).toContainText('Complete');

  await page.getByRole('link', { name: 'Completed' }).click();
  await expect(page.locator('.task-row').filter({ hasText: 'Write the release notes' })).toBeVisible();

  await page.getByRole('link', { name: 'Open' }).click();
  await expect(page.locator('.task-row').filter({ hasText: 'Write the release notes' })).toHaveCount(0);
});

test('shows a dismissible toast when a task is toggled', async ({ page }) => {
  await signUp(page, 'Margaret Hamilton');
  const goalId = await createGoal(page, `Toast ${randomUUID()}`);

  await createTask(page, goalId, 'Confirm the abort', 'medium', isoDate(0));

  const row = page.locator('.task-row').filter({ hasText: 'Confirm the abort' });
  await row.getByRole('checkbox').click();

  await expect(row.getByRole('checkbox')).toBeChecked();
  await expect(row).toContainText('Complete');

  const toast = page.locator('.toast').filter({ hasText: 'Task completed.' });
  await expect(toast).toBeVisible();
  await expect(toast).toHaveAttribute('role', 'status');

  await page.getByRole('button', { name: 'Dismiss notification' }).click();
  await expect(toast).toBeHidden();
});

test('orders due tasks by priority on the daily plan', async ({ page }) => {
  await signUp(page, 'Katherine Johnson');
  const goalId = await createGoal(page, `Run ${randomUUID()}`);

  await createTask(page, goalId, 'High priority', 'high', isoDate(0));
  await createTask(page, goalId, 'Medium priority', 'medium', isoDate(-1));
  await createTask(page, goalId, 'Low priority', 'low', isoDate(0));

  await page.goto('/daily');
  await expect(page.getByText(/3 tasks are due today or earlier/)).toBeVisible();
  await expect(page.locator('.task-row .task-title')).toHaveText([
    'High priority',
    'Medium priority',
    'Low priority',
  ]);
});