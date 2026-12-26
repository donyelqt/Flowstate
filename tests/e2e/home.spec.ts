import { expect, test } from '@playwright/test';

test('home page renders the Flowstate landing content', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1, name: 'Flowstate' })).toBeVisible();
  await expect(
    page.getByText('Turn goals into milestones, tasks, and a daily plan.'),
  ).toBeVisible();
});
