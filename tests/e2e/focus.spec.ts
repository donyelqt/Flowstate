import { randomUUID } from 'node:crypto';

import { expect, test, type Page } from '@playwright/test';

const PASSWORD = 'FlowstateTest123!';

async function signUp(page: Page, name: string) {
  const email = `flowstate.focus.${randomUUID()}@example.com`;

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

async function createTask(page: Page, goalId: string, title: string) {
  await page.goto(`/tasks/new?goalId=${goalId}`);
  await page.getByLabel('Title').fill(title);
  await page.getByRole('button', { name: 'Create task' }).click();
  await expect(page).toHaveURL(/\/tasks$/);
  await expect(page.locator('.task-row').filter({ hasText: title })).toBeVisible();
}

test('unauthenticated visitors are redirected from focus', async ({ page }) => {
  await page.goto('/focus');

  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back.' })).toBeVisible();
});

test('starts, restores, stops, and summarizes a focus session', async ({ page }) => {
  const taskTitle = `Deep work ${randomUUID()}`;

  await signUp(page, 'Ada Lovelace');
  const goalId = await createGoal(page, `Focus goal ${randomUUID()}`);

  await createTask(page, goalId, taskTitle);

  await page.goto('/focus');
  await expect(page).toHaveURL(/\/focus$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Focus' })).toBeVisible();
  await expect(page.getByLabel('Task')).toHaveValue(/.+/);
  await expect(page.getByRole('heading', { name: 'Session history' })).toBeVisible();
  await expect(page.getByText('No completed focus sessions yet.')).toBeVisible();

  await page.getByRole('button', { name: 'Start focus' }).click();
  await expect(page.getByText(`Focusing on ${taskTitle}.`)).toBeVisible();

  const timer = page.getByRole('timer', { name: 'Elapsed focus time' });
  await expect(timer).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop focus' })).toBeVisible();
  await expect(page.getByLabel('Task')).toBeDisabled();
  await expect(timer).not.toHaveText('00:00:00', { timeout: 10_000 });

  await expect(page.getByText('Focus session running')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Goals' })).toHaveAttribute('aria-disabled', 'true');
  await page.keyboard.press('Control+K');
  await expect(page.getByRole('dialog', { name: 'Command palette' })).toHaveCount(0);

  await page.goto('/goals');
  await expect(page).toHaveURL(/\/focus$/);
  await expect(page.getByText(`Focusing on ${taskTitle}.`)).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL(/\/focus$/);
  await expect(page.getByText(`Focusing on ${taskTitle}.`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop focus' })).toBeVisible();
  const restoredTimer = page.getByRole('timer', { name: 'Elapsed focus time' });
  await expect(restoredTimer).toBeVisible();
  await expect(restoredTimer).not.toHaveText('00:00:00');

  await page.getByRole('button', { name: 'Stop focus' }).click();
  await expect(page.getByRole('button', { name: 'Start focus' })).toBeVisible();
  await expect(page.getByRole('timer', { name: 'Elapsed focus time' })).toHaveCount(0);
  await expect(page.getByText('Focus session running')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Goals' })).not.toHaveAttribute(
    'aria-disabled',
    'true',
  );

  const sessionRow = page.locator('.focus-session-row').filter({ hasText: taskTitle });
  await expect(sessionRow).toBeVisible();
  await expect(sessionRow.locator('.focus-session-duration')).not.toHaveText('0s');

  const trackedRow = page.locator('.focus-tracked-row').filter({ hasText: taskTitle });
  await expect(trackedRow).toBeVisible();
  await expect(trackedRow.locator('.focus-tracked-duration')).not.toHaveText('0s');
  await expect(page.locator('.focus-total')).not.toHaveText('Total tracked: 0s');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Start focus' })).toBeVisible();
  await expect(page.locator('.focus-session-row').filter({ hasText: taskTitle })).toBeVisible();
  await expect(page.locator('.focus-tracked-row').filter({ hasText: taskTitle })).toBeVisible();

  await page.getByRole('link', { name: 'Goals' }).click();
  await expect(page).toHaveURL(/\/goals$/);
});
