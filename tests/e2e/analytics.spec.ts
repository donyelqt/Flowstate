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

async function sumTrendTable(page: Page, caption: string) {
  return page
    .getByRole('table', { name: caption })
    .locator('tbody tr')
    .evaluateAll((rows) => {
      const totals = rows.reduce(
        (acc, row) => {
          const cells = row.querySelectorAll('td');
          acc.created += Number(cells[0]?.textContent ?? 0);
          acc.completed += Number(cells[1]?.textContent ?? 0);
          return acc;
        },
        { created: 0, completed: 0 },
      );

      return totals;
    });
}

test('sums the trend tables to the task totals', async ({ page }) => {
  await signUp(page, 'Ada Lovelace');
  const goalId = await createGoal(page, `Trends ${randomUUID()}`);

  await createTask(page, goalId, 'First task', 'high', new Date().toISOString().slice(0, 10));
  await createTask(page, goalId, 'Second task', 'medium', new Date().toISOString().slice(0, 10));
  await createTask(page, goalId, 'Third task', 'low', new Date().toISOString().slice(0, 10));

  const firstRow = page.locator('.task-row').filter({ hasText: 'First task' });
  const secondRow = page.locator('.task-row').filter({ hasText: 'Second task' });

  await firstRow.getByRole('checkbox').click();
  await expect(firstRow).toContainText('Complete');
  await secondRow.getByRole('checkbox').click();
  await expect(secondRow).toContainText('Complete');

  await page.goto('/analytics');

  await expect(await sumTrendTable(page, 'Last 7 days')).toEqual({
    created: 3,
    completed: 2,
  });
  await expect(await sumTrendTable(page, 'Last 30 days')).toEqual({
    created: 3,
    completed: 2,
  });
});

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
