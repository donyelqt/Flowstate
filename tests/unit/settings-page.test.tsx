import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const refresh = vi.hoisted(() => vi.fn());
const updateProfileAction = vi.hoisted(() => vi.fn());

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh }),
}));

vi.mock('@/server/actions/settings', () => ({
  updateProfileAction,
}));

import { SettingsAccountForm } from '@/components/SettingsAccountForm';
import { SettingsIndex } from '@/components/SettingsIndex';

describe('SettingsAccountForm', () => {
  beforeEach(() => {
    refresh.mockClear();
    updateProfileAction.mockReset();
  });

  it('saves a name change and shows a status', async () => {
    updateProfileAction.mockResolvedValue({
      ok: true,
      data: { name: 'New Name', email: 'test@example.com' },
    });

    render(<SettingsAccountForm name="Test User" email="test@example.com" />);

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'New Name' },
    });
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled();

    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Saved changes.');
    });
    expect(updateProfileAction).toHaveBeenCalledWith({ name: 'New Name' });
    expect(refresh).toHaveBeenCalled();
  });

  it('shows a field error without saving', async () => {
    render(<SettingsAccountForm name="Test User" email="test@example.com" />);

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Enter your name.')).toBeVisible();
    expect(updateProfileAction).not.toHaveBeenCalled();
  });

  it('restores values when Cancel is used', async () => {
    render(<SettingsAccountForm name="Test User" email="test@example.com" />);

    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Unsaved Name' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByLabelText('Name')).toHaveValue('Test User');
    expect(screen.getByLabelText('Email')).toHaveValue('test@example.com');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeDisabled();
  });
});

describe('SettingsIndex', () => {
  it('switches between account and appearance', () => {
    render(<SettingsIndex name="Test User" email="test@example.com" />);

    expect(screen.getByRole('heading', { level: 2, name: 'Account' })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Appearance' }));

    expect(screen.getByRole('heading', { level: 2, name: 'Appearance' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Light' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Dark' })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Account' }));

    expect(screen.getByRole('heading', { level: 2, name: 'Account' })).toBeVisible();
  });
});
