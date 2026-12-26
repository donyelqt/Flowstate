import { expect, test, type Page } from '@playwright/test';

const sampleTask = 'Outline the portfolio case study';

async function signInDemo(page: Page) {
  await page.getByRole('button', { name: 'Try demo' }).click();
  await expect(page).toHaveURL(/\/overview$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Flowstate' })).toBeVisible();
  await expect(page.getByText(sampleTask)).toBeVisible();
}

test('try demo signs in from the landing page', async ({ page }) => {
  await page.goto('/');

  await signInDemo(page);
});

test('try demo signs in from the sign-in page', async ({ page }) => {
  await page.goto('/sign-in');

  await signInDemo(page);
});

test('try demo signs in from the sign-up page', async ({ page }) => {
  await page.goto('/sign-up');

  await signInDemo(page);
});