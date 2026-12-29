import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const refresh = vi.hoisted(() => vi.fn());
const updateProfileAction = vi.hoisted(() => vi.fn());
const getSessionUser = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh }),
}));

vi.mock('@/server/actions/settings', () => ({
  updateProfileAction,
}));

vi.mock('@/server/session', () => ({
  getSessionUser,
}));

import SettingsPage from '@/app/(protected)/settings/page';

const user = {
  id: 'user-1',
  name: 'Test User',
  email: 'test@example.com',
};

describe('SettingsPage', () => {
  beforeEach(() => {
    refresh.mockClear();
    updateProfileAction.mockReset();
    getSessionUser.mockReset();
    getSessionUser.mockResolvedValue(user);
  });

  it('shows the settings index, account form, and appearance controls', async () => {
    render(await SettingsPage());

    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    expect(screen.getByRole('navigation', { name: 'Settings sections' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Account' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByLabelText('Name')).toHaveValue('Test User');
    expect(screen.getByLabelText('Email')).toHaveValue('test@example.com');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Appearance' }));

    expect(screen.getByRole('button', { name: 'Appearance' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByRole('button', { name: 'Light' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Dark' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Textured' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Plain' })).toBeVisible();
  });

  it('saves a profile change', async () => {
    updateProfileAction.mockResolvedValue({
      ok: true,
      data: { name: 'New Name', email: 'test@example.com' },
    });

    render(await SettingsPage());

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'New Name' },
    });
    expect(screen.getByLabelText('Email')).toHaveValue('test@example.com');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Saved changes.');
    });
    expect(updateProfileAction).toHaveBeenCalledWith({
      name: 'New Name',
    });
    expect(refresh).toHaveBeenCalled();
  });

  it('shows a field error without saving', async () => {
    render(await SettingsPage());

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Enter your name.')).toBeVisible();
    expect(updateProfileAction).not.toHaveBeenCalled();
  });

  it('restores the saved values when Cancel is used', async () => {
    render(await SettingsPage());

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Unsaved Name' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByLabelText('Name')).toHaveValue('Test User');
    expect(screen.getByLabelText('Email')).toHaveValue('test@example.com');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });
});
