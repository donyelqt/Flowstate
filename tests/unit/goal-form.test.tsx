import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { pushMock, refreshMock, createGoalActionMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
  createGoalActionMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

vi.mock('@/server/actions/goals', () => ({
  createGoalAction: createGoalActionMock,
}));

import { GoalForm } from '@/components/GoalForm';

describe('GoalForm', () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    createGoalActionMock.mockReset();
  });

  it('validates required title and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    render(<GoalForm />);

    await user.click(screen.getByRole('button', { name: 'Create goal' }));

    expect(await screen.findByText('Enter a goal title.')).toBeVisible();
    expect(screen.getByLabelText('Title')).toHaveFocus();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
    expect(createGoalActionMock).not.toHaveBeenCalled();
  });

  it('saves trimmed goal values and navigates to the goals list', async () => {
    const user = userEvent.setup();
    createGoalActionMock.mockResolvedValue({
      ok: true,
      data: {
        id: '11111111-1111-4111-8111-111111111111',
        userId: 'user-1',
        title: 'Launch Flowstate',
        description: 'Ship v1',
        deadline: '2026-12-31',
        status: 'active',
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    });
    render(<GoalForm />);

    await user.type(screen.getByLabelText('Title'), '  Launch Flowstate  ');
    await user.type(screen.getByLabelText('Description'), ' Ship v1 ');
    await user.type(screen.getByLabelText('Deadline'), '2026-12-31');
    await user.click(screen.getByRole('button', { name: 'Create goal' }));

    await waitFor(() => {
      expect(createGoalActionMock).toHaveBeenCalledWith({
        title: 'Launch Flowstate',
        description: 'Ship v1',
        deadline: '2026-12-31',
      });
    });
    expect(pushMock).toHaveBeenCalledWith('/goals');
    expect(refreshMock).toHaveBeenCalled();
  });

  it('shows field errors returned by the server action and focuses the first field', async () => {
    const user = userEvent.setup();
    createGoalActionMock.mockResolvedValue({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Check the highlighted fields.',
        fieldErrors: {
          title: 'Enter a goal title.',
          deadline: 'Enter a valid deadline.',
        },
      },
    });
    render(<GoalForm />);

    await user.type(screen.getByLabelText('Title'), 'Launch Flowstate');
    await user.click(screen.getByRole('button', { name: 'Create goal' }));

    expect(await screen.findByText('Enter a goal title.')).toBeVisible();
    expect(screen.getByText('Enter a valid deadline.')).toBeVisible();
    expect(screen.getByLabelText('Title')).toHaveFocus();
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('shows a general API error and recovers on retry', async () => {
    const user = userEvent.setup();
    createGoalActionMock
      .mockResolvedValueOnce({
        ok: false,
        error: { code: 'DATABASE_ERROR', message: 'Could not save goal right now.' },
      })
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce({
        ok: true,
        data: {
          id: '11111111-1111-4111-8111-111111111111',
          userId: 'user-1',
          title: 'Launch Flowstate',
          description: null,
          deadline: null,
          status: 'active',
          createdAt: new Date('2026-12-01T00:00:00.000Z'),
        },
      });
    render(<GoalForm />);

    await user.type(screen.getByLabelText('Title'), 'Launch Flowstate');
    await user.click(screen.getByRole('button', { name: 'Create goal' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save goal right now.');
    expect(screen.getByRole('button', { name: 'Create goal' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Create goal' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Could not create goal. Try again.');
    });

    await user.click(screen.getByRole('button', { name: 'Create goal' }));
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith('/goals');
    });
  });
});
