import { randomUUID } from 'node:crypto';

import { expect, test } from '@playwright/test';

const PASSWORD = 'FlowstateTest123!';

test('sign-up validates input, creates an account, signs out, and signs in', async ({ page }) => {
  const email = `flowstate.e2e.${randomUUID()}@example.com`;

  await page.goto('/sign-up');
  await expect(page.getByRole('heading', { level: 1, name: 'Start your first chain.' })).toBeVisible();

  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter your name.')).toBeVisible();
  await expect(page.getByText('Enter your email.')).toBeVisible();
  await expect(page.getByText('Enter a password.')).toBeVisible();
  await expect(page.getByLabel('Name')).toBeFocused();

  await page.getByLabel('Name').fill('Ada Lovelace');
  await page.getByLabel('Email').fill('not-an-email');
  await page.getByLabel('Password').fill('short');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Use at least 8 characters.')).toBeVisible();
  await expect(page.getByLabel('Email')).toBeFocused();
  await expect(page.getByLabel('Email')).toHaveAttribute('aria-invalid', 'true');

  await page.getByLabel('Email').fill(`  ${email.toUpperCase()}  `);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText('Ada Lovelace', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText('Ada Lovelace', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.goto('/sign-up');
  await page.getByLabel('Name').fill('Ada Lovelace');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(
    page.getByText('An account with this email already exists. Sign in instead.'),
  ).toBeVisible();
  await expect(page.getByLabel('Email')).toBeFocused();
});

test('sign-in validates input and reports wrong credentials', async ({ page }) => {
  const submit = page.getByRole('button', { name: 'Sign in' });

  await page.goto('/sign-in');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back.' })).toBeVisible();

  await submit.click();
  await expect(page.getByText('Enter your email.')).toBeVisible();
  await expect(page.getByText('Enter your password.')).toBeVisible();
  await expect(page.getByLabel('Email')).toBeFocused();

  await page.getByLabel('Email').fill('not-an-email');
  await page.getByLabel('Password').fill('password123');
  await submit.click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Enter your password.')).toHaveCount(0);
  await expect(page.getByLabel('Email')).toBeFocused();

  await page.getByLabel('Email').fill(`missing-${randomUUID()}@example.com`);
  await page.getByLabel('Password').fill('WrongPassword123!');
  await submit.click();
  await expect(page.getByText('Email or password is incorrect.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
});
