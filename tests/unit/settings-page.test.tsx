import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/server/session', () => ({
  getSessionUser: vi.fn().mockResolvedValue({
    id: 'user-1',
    name: 'Test User',
    email: 'test@example.com',
  }),
}));

import SettingsPage from '@/app/(protected)/settings/page';

describe('SettingsPage', () => {
  it('shows account details, a back link, and the appearance preference controls', async () => {
    render(await SettingsPage());

    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    expect(screen.getByText('Test User')).toBeVisible();
    expect(screen.getByText('test@example.com')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to overview' })).toHaveAttribute(
      'href',
      '/overview',
    );
    expect(screen.getByRole('button', { name: 'Light' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Dark' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Textured' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Plain' })).toBeVisible();
  });
});
