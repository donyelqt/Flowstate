import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { refreshMock, updateGoalActionMock } = vi.hoisted(() => ({
  refreshMock: vi.fn(),
  updateGoalActionMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: refreshMock }),
}));

vi.mock('@/server/actions/goals', () => ({
  updateGoalAction: updateGoalActionMock,
}));

import { GoalStatusControl } from '@/components/GoalStatusControl';

const GOAL_ID = '11111111-1111-4111-8111-111111111111';

describe('GoalStatusControl', () => {
  beforeEach(() => {
    refreshMock.mockReset();
    updateGoalActionMock.mockReset();
  });

  it('marks an active goal complete and refreshes the page', async () => {
    const user = userEvent.setup();
    updateGoalActionMock.mockResolvedValue({
      ok: true,
      data: {
        id: GOAL_ID,
        userId: 'user-1',
        title: 'Launch Flowstate',
        description: null,
        deadline: null,
        status: 'completed',
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    });
    render(<GoalStatusControl goalId={GOAL_ID} status="active" />);

    await user.click(screen.getByRole('button', { name: 'Mark complete' }));

    await waitFor(() => {
      expect(updateGoalActionMock).toHaveBeenCalledWith(GOAL_ID, { status: 'completed' });
    });
    expect(refreshMock).toHaveBeenCalled();
  });

  it('reopens a completed goal', async () => {
    const user = userEvent.setup();
    updateGoalActionMock.mockResolvedValue({
      ok: true,
      data: {
        id: GOAL_ID,
        userId: 'user-1',
        title: 'Launch Flowstate',
        description: null,
        deadline: null,
        status: 'active',
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    });
    render(<GoalStatusControl goalId={GOAL_ID} status="completed" />);

    await user.click(screen.getByRole('button', { name: 'Reopen goal' }));

    await waitFor(() => {
      expect(updateGoalActionMock).toHaveBeenCalledWith(GOAL_ID, { status: 'active' });
    });
    expect(refreshMock).toHaveBeenCalled();
  });

  it('shows API and network errors and allows retry', async () => {
    const user = userEvent.setup();
    updateGoalActionMock
      .mockResolvedValueOnce({
        ok: false,
        error: { code: 'DATABASE_ERROR', message: 'Could not update goal right now.' },
      })
      .mockRejectedValueOnce(new Error('network down'));

    render(<GoalStatusControl goalId={GOAL_ID} status="active" />);

    await user.click(screen.getByRole('button', { name: 'Mark complete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not update goal right now.');
    expect(screen.getByRole('button', { name: 'Mark complete' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Mark complete' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Could not update goal. Try again.');
    });
    expect(refreshMock).not.toHaveBeenCalled();
  });
});
