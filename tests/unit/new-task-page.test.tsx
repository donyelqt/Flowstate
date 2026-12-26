import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { requirePageUserIdMock, listGoalsMock, taskFormMock } = vi.hoisted(() => ({
  requirePageUserIdMock: vi.fn(),
  listGoalsMock: vi.fn(),
  taskFormMock: vi.fn(),
}));

vi.mock('@/server/session', () => ({
  requirePageUserId: requirePageUserIdMock,
}));

vi.mock('@/server/db/adapters/goals', () => ({
  goalModule: { listGoals: listGoalsMock },
}));

vi.mock('@/components/TaskForm', () => ({
  TaskForm: (props: { goals: unknown[]; initialGoalId?: string }) => {
    taskFormMock(props);
    return <div data-testid="task-form" />;
  },
}));

import NewTaskPage from '@/app/(protected)/tasks/new/page';
import type { Goal } from '@/server/db/schema';

const GOAL_ID = '11111111-1111-4111-8111-111111111111';
const GOAL_ID_2 = '22222222-2222-4222-8222-222222222222';

function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: GOAL_ID,
    userId: 'user-1',
    title: 'Launch Flowstate',
    description: null,
    deadline: null,
    status: 'active',
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  };
}

function renderPage(params: Record<string, string | string[]> = {}) {
  return NewTaskPage({ searchParams: Promise.resolve(params) });
}

describe('NewTaskPage', () => {
  beforeEach(() => {
    requirePageUserIdMock.mockReset();
    requirePageUserIdMock.mockResolvedValue('user-1');
    listGoalsMock.mockReset();
    taskFormMock.mockClear();
  });

  it('loads goal options and renders the task form', async () => {
    listGoalsMock.mockResolvedValue({
      items: [makeGoal(), makeGoal({ id: GOAL_ID_2, title: 'Write a novel' })],
      total: 2,
      limit: 100,
      offset: 0,
    });

    render(await renderPage());

    expect(listGoalsMock).toHaveBeenCalledWith('user-1', { limit: 100 });
    expect(screen.getByRole('heading', { level: 1, name: 'New task' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to tasks' })).toHaveAttribute('href', '/tasks');
    expect(taskFormMock).toHaveBeenCalledWith({
      goals: [
        { id: GOAL_ID, title: 'Launch Flowstate' },
        { id: GOAL_ID_2, title: 'Write a novel' },
      ],
      initialGoalId: undefined,
    });
  });

  it('preselects a valid goalId query parameter', async () => {
    listGoalsMock.mockResolvedValue({
      items: [makeGoal(), makeGoal({ id: GOAL_ID_2, title: 'Write a novel' })],
      total: 2,
      limit: 100,
      offset: 0,
    });

    render(await renderPage({ goalId: [GOAL_ID_2, GOAL_ID] }));

    expect(taskFormMock).toHaveBeenCalledWith(
      expect.objectContaining({ initialGoalId: GOAL_ID_2 }),
    );
  });

  it('ignores an unknown goalId query parameter', async () => {
    listGoalsMock.mockResolvedValue({
      items: [makeGoal()],
      total: 1,
      limit: 100,
      offset: 0,
    });

    render(await renderPage({ goalId: 'unknown-goal' }));

    expect(taskFormMock).toHaveBeenCalledWith(expect.objectContaining({ initialGoalId: undefined }));
  });

  it('shows an error state when goals fail to load', async () => {
    listGoalsMock.mockRejectedValue(new Error('database offline'));

    render(await renderPage());

    expect(screen.getByRole('heading', { name: 'Goals could not load.' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load goals. Try again.');
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/tasks/new');
    expect(taskFormMock).not.toHaveBeenCalled();
  });
});
