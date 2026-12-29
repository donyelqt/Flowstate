import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

import { CommandPalette } from '@/components/CommandPalette';

describe('CommandPalette', () => {
  it('renders nothing when closed', () => {
    render(<CommandPalette open={false} onClose={() => {}} />);

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('lists every command when open', () => {
    render(<CommandPalette open onClose={() => {}} />);

    expect(screen.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
    expect(screen.getByRole('option', { name: 'Overview' })).toBeVisible();
    expect(screen.getByRole('option', { name: 'New task' })).toBeVisible();
  });

  it('filters commands as the user types', async () => {
    const user = userEvent.setup();
    render(<CommandPalette open onClose={() => {}} />);

    await user.type(screen.getByRole('combobox', { name: 'Search commands' }), 'analytic');

    expect(screen.getByRole('option', { name: 'Analytics' })).toBeVisible();
    expect(screen.queryByRole('option', { name: 'Overview' })).toBeNull();
  });

  it('navigates on enter and closes', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<CommandPalette open onClose={onClose} />);

    await user.type(screen.getByRole('combobox', { name: 'Search commands' }), 'analytics');
    await user.keyboard('{Enter}');

    expect(pushMock).toHaveBeenCalledWith('/analytics');
    expect(onClose).toHaveBeenCalled();
  });

  it('moves the active option with arrow keys', async () => {
    const user = userEvent.setup();
    render(<CommandPalette open onClose={() => {}} />);

    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('option', { name: 'Daily plan' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  });

  it('shows an empty message when nothing matches', async () => {
    const user = userEvent.setup();
    render(<CommandPalette open onClose={() => {}} />);

    await user.type(screen.getByRole('combobox', { name: 'Search commands' }), 'zzzz');

    expect(screen.getByText(/No commands match/)).toBeVisible();
  });
});
