import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { requirePageUserIdMock, listGoalsMock } = vi.hoisted(() => ({
  requirePageUserIdMock: vi.fn(),
  listGoalsMock: vi.fn(),
}));

vi.mock('@/server/session', () => ({
  requirePageUserId: requirePageUserIdMock,
}));

vi.mock('@/server/db/adapters/goals', () => ({
  goalModule: { listGoals: listGoalsMock },
}));

import GoalsPage from '@/app/(protected)/goals/page';
import type { Goal } from '@/server/db/schema';

const ACTIVE_ID = '11111111-1111-4111-8111-111111111111';
const COMPLETED_ID = '22222222-2222-4222-8222-222222222222';

function makeGoal(overrides: Partial<Goal>): Goal {
  return {
    id: ACTIVE_ID,
    userId: 'user-1',
    title: 'Launch Flowstate',
    description: 'Ship v1',
    deadline: '2026-12-31',
    status: 'active',
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  };
}

function renderPage(params: Record<string, string> = {}) {
  return GoalsPage({ searchParams: Promise.resolve(params) });
}

describe('GoalsPage', () => {
  beforeEach(() => {
    requirePageUserIdMock.mockReset();
    requirePageUserIdMock.mockResolvedValue('user-1');
    listGoalsMock.mockReset();
  });

  it('lists goals with status filter tabs and marks the current filter', async () => {
    const activeGoal = makeGoal({});
    const completedGoal = makeGoal({
      id: COMPLETED_ID,
      title: 'Ship landing page',
      description: null,
      deadline: null,
      status: 'completed',
    });
    listGoalsMock.mockResolvedValue({
      items: [activeGoal, completedGoal],
      total: 2,
      limit: 20,
      offset: 0,
    });

    render(await renderPage());

    expect(requirePageUserIdMock).toHaveBeenCalled();
    expect(listGoalsMock).toHaveBeenCalledWith('user-1', {
      status: 'all',
      limit: 20,
      offset: 0,
    });
    expect(screen.getByText('2 goals in this view.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'All' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Active' })).toHaveAttribute(
      'href',
      '/goals?status=active',
    );
    expect(screen.getByRole('link', { name: 'Completed' })).toHaveAttribute(
      'href',
      '/goals?status=completed',
    );
    expect(screen.getByRole('link', { name: 'Launch Flowstate' })).toHaveAttribute(
      'href',
      `/goals/${ACTIVE_ID}`,
    );
    expect(screen.getByText('Ship v1')).toBeVisible();
    expect(screen.getByText('Deadline 2026-12-31')).toBeVisible();
    expect(screen.getByText('No deadline')).toBeVisible();
  });

  it('passes the completed status filter to the goal query', async () => {
    listGoalsMock.mockResolvedValue({
      items: [
        makeGoal({
          id: COMPLETED_ID,
          title: 'Ship landing page',
          status: 'completed',
        }),
      ],
      total: 1,
      limit: 20,
      offset: 0,
    });

    render(await renderPage({ status: 'completed' }));

    expect(listGoalsMock).toHaveBeenCalledWith('user-1', {
      status: 'completed',
      limit: 20,
      offset: 0,
    });
    expect(screen.getByRole('link', { name: 'Completed' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(screen.getByText('1 goal in this view.')).toBeVisible();
  });

  it('falls back to all goals for an unknown status filter', async () => {
    listGoalsMock.mockResolvedValue({ items: [], total: 0, limit: 20, offset: 0 });

    render(await renderPage({ status: 'archived' }));

    expect(listGoalsMock).toHaveBeenCalledWith('user-1', {
      status: 'all',
      limit: 20,
      offset: 0,
    });
    expect(screen.getByRole('link', { name: 'All' })).toHaveAttribute('aria-current', 'page');
  });

  it('shows filter-specific empty states', async () => {
    listGoalsMock.mockResolvedValue({ items: [], total: 0, limit: 20, offset: 0 });

    const { unmount } = render(await renderPage({ status: 'completed' }));
    expect(screen.getByRole('heading', { name: 'No completed goals yet.' })).toBeVisible();
    expect(
      screen.getByText('Finished goals collect here once you mark them complete.'),
    ).toBeVisible();
    unmount();

    listGoalsMock.mockResolvedValue({ items: [], total: 0, limit: 20, offset: 0 });
    render(await renderPage({ status: 'active' }));
    expect(screen.getByRole('heading', { name: 'No active goals.' })).toBeVisible();
    expect(
      screen.getByText('Create a goal to start planning milestones and tasks.'),
    ).toBeVisible();
  });

  it('renders pagination links for previous and next pages', async () => {
    listGoalsMock.mockResolvedValue({
      items: [makeGoal({}), makeGoal({ id: COMPLETED_ID, title: 'Second goal' })],
      total: 45,
      limit: 20,
      offset: 20,
    });

    render(await renderPage({ offset: '20' }));

    expect(listGoalsMock).toHaveBeenCalledWith('user-1', {
      status: 'all',
      limit: 20,
      offset: 20,
    });
    expect(screen.getByText('Showing 21-22 of 45')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Previous' })).toHaveAttribute('href', '/goals');
    expect(screen.getByRole('link', { name: 'Next' })).toHaveAttribute(
      'href',
      '/goals?offset=40',
    );
  });

  it('preserves non-default pagination limits in links', async () => {
    listGoalsMock.mockResolvedValue({
      items: [makeGoal({})],
      total: 101,
      limit: 100,
      offset: 0,
    });

    render(await renderPage({ limit: '500', status: 'active' }));

    expect(listGoalsMock).toHaveBeenCalledWith('user-1', {
      status: 'active',
      limit: 100,
      offset: 0,
    });
    expect(screen.queryByRole('link', { name: 'Previous' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Next' })).toHaveAttribute(
      'href',
      '/goals?status=active&offset=100&limit=100',
    );
  });

  it('shows an error state when goals cannot load', async () => {
    listGoalsMock.mockRejectedValue(new Error('database offline'));

    render(await renderPage());

    expect(screen.getByRole('heading', { name: 'Goals could not load.' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load goals. Try again.');
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/goals');
  });
});

