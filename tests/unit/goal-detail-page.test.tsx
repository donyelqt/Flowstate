import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  requirePageUserIdMock,
  getGoalMock,
  listMilestonesMock,
  listTasksMock,
  statusControlMock,
  milestoneListMock,
  taskListMock,
} = vi.hoisted(() => ({
  requirePageUserIdMock: vi.fn(),
  getGoalMock: vi.fn(),
  listMilestonesMock: vi.fn(),
  listTasksMock: vi.fn(),
  statusControlMock: vi.fn(),
  milestoneListMock: vi.fn(),
  taskListMock: vi.fn(),
}));

vi.mock('@/server/session', () => ({
  requirePageUserId: requirePageUserIdMock,
}));

vi.mock('@/server/db/adapters/goals', () => ({
  goalModule: { getGoal: getGoalMock },
}));

vi.mock('@/server/db/adapters/milestones', () => ({
  milestoneModule: { listMilestones: listMilestonesMock },
}));

vi.mock('@/server/db/adapters/tasks', () => ({
  taskModule: { listTasks: listTasksMock },
}));

vi.mock('@/components/GoalStatusControl', () => ({
  GoalStatusControl: (props: { goalId: string; status: string }) => {
    statusControlMock(props);
    return <div data-testid="goal-status-control" />;
  },
}));

vi.mock('@/components/MilestoneList', () => ({
  MilestoneList: (props: { goalId: string; initialMilestones: unknown[] }) => {
    milestoneListMock(props);
    return <div data-testid="milestone-list" />;
  },
}));

vi.mock('@/components/TaskList', () => ({
  TaskList: (props: {
    initialTasks: unknown[];
    emptyActionHref?: string;
    emptyActionLabel?: string;
  }) => {
    taskListMock(props);
    return <div data-testid="task-list" />;
  },
}));

import GoalDetailPage from '@/app/(protected)/goals/[id]/page';
import type { Goal, Milestone, Task } from '@/server/db/schema';

const GOAL_ID = '11111111-1111-4111-8111-111111111111';

function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: GOAL_ID,
    userId: 'user-1',
    title: 'Launch Flowstate',
    description: 'Ship the first version',
    deadline: '2026-12-31',
    status: 'active',
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  };
}

const milestone: Milestone = {
  id: '22222222-2222-4222-8222-222222222222',
  goalId: GOAL_ID,
  title: 'Design',
  order: 0,
  isComplete: false,
};

const task: Task = {
  id: '33333333-3333-4333-8333-333333333333',
  goalId: GOAL_ID,
  milestoneId: null,
  title: 'Draft spec',
  description: null,
  priority: 'medium',
  dueDate: '2026-12-26',
  isComplete: false,
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
};

function renderPage(
  id = GOAL_ID,
  searchParams?: Promise<{ tasksPage?: string; milestonesPage?: string }>,
) {
  return GoalDetailPage({ params: Promise.resolve({ id }), searchParams });
}

describe('GoalDetailPage', () => {
  beforeEach(() => {
    requirePageUserIdMock.mockReset();
    requirePageUserIdMock.mockResolvedValue('user-1');
    getGoalMock.mockReset();
    listMilestonesMock.mockReset();
    listTasksMock.mockReset();
    statusControlMock.mockClear();
    milestoneListMock.mockClear();
    taskListMock.mockClear();
  });

  it('renders goal details with milestone and task panels', async () => {
    getGoalMock.mockResolvedValue(makeGoal());
    listMilestonesMock.mockResolvedValue({
      items: [milestone],
      total: 1,
      limit: 100,
      offset: 0,
    });
    listTasksMock.mockResolvedValue({ items: [task], total: 1, limit: 100, offset: 0 });

    render(await renderPage());

    expect(getGoalMock).toHaveBeenCalledWith('user-1', GOAL_ID);
    expect(listMilestonesMock).toHaveBeenCalledWith('user-1', GOAL_ID, { limit: 100 });
    expect(listTasksMock).toHaveBeenCalledWith('user-1', { goalId: GOAL_ID, limit: 100 });
    expect(screen.getByRole('heading', { level: 1, name: 'Launch Flowstate' })).toBeVisible();
    expect(screen.getByText('Ship the first version')).toBeVisible();
    expect(screen.getByText('active')).toBeVisible();
    expect(screen.getByText('Deadline 2026-12-31')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Add task' })).toHaveAttribute(
      'href',
      `/tasks/new?goalId=${GOAL_ID}`,
    );
    expect(statusControlMock).toHaveBeenCalledWith({ goalId: GOAL_ID, status: 'active' });
    expect(milestoneListMock).toHaveBeenCalledWith({
      goalId: GOAL_ID,
      initialMilestones: [milestone],
    });
    expect(taskListMock).toHaveBeenCalledWith({
      initialTasks: [task],
      emptyTitle: 'No tasks for this goal yet.',
      emptyDescription: 'Add a task to put this goal into motion.',
      emptyActionHref: `/tasks/new?goalId=${GOAL_ID}`,
      emptyActionLabel: 'Add task',
    });
  });

  it('shows fallback copy when description and deadline are absent', async () => {
    getGoalMock.mockResolvedValue(
      makeGoal({ description: null, deadline: null, status: 'completed' }),
    );
    listMilestonesMock.mockResolvedValue({ items: [], total: 0, limit: 100, offset: 0 });
    listTasksMock.mockResolvedValue({ items: [], total: 0, limit: 100, offset: 0 });

    render(await renderPage());

    expect(screen.getByText('No description yet.')).toBeVisible();
    expect(screen.getByText('No deadline')).toBeVisible();
    expect(statusControlMock).toHaveBeenCalledWith({ goalId: GOAL_ID, status: 'completed' });
  });

  it('renders an error state when the goal cannot be loaded', async () => {
    getGoalMock.mockRejectedValue(new Error('database offline'));

    render(await renderPage());

    expect(screen.getByRole('heading', { level: 1, name: 'Goal unavailable' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load this goal. Try again.');
    expect(screen.getByRole('link', { name: 'View all goals' })).toHaveAttribute('href', '/goals');
    expect(milestoneListMock).not.toHaveBeenCalled();
  });

  it('renders an error state when related milestones fail to load', async () => {
    getGoalMock.mockResolvedValue(makeGoal());
    listMilestonesMock.mockRejectedValue(new Error('database offline'));
    listTasksMock.mockResolvedValue({ items: [], total: 0, limit: 100, offset: 0 });

    render(await renderPage());

    expect(screen.getByRole('heading', { name: 'This goal could not load.' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load this goal. Try again.');
  });

  it('paginates tasks and milestones independently', async () => {
    getGoalMock.mockResolvedValue(makeGoal());
    listMilestonesMock.mockResolvedValue({
      items: [milestone],
      total: 150,
      limit: 100,
      offset: 0,
    });
    listTasksMock.mockResolvedValue({
      items: [task],
      total: 150,
      limit: 100,
      offset: 100,
    });

    render(await renderPage(GOAL_ID, Promise.resolve({ tasksPage: '2' })));

    expect(listMilestonesMock).toHaveBeenCalledWith('user-1', GOAL_ID, { limit: 100 });
    expect(listTasksMock).toHaveBeenCalledWith('user-1', {
      goalId: GOAL_ID,
      limit: 100,
      offset: 100,
    });
    expect(screen.getByText('Showing 1-1 of 150')).toBeVisible();
    expect(screen.getByText('Showing 101-101 of 150')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Previous' })).toHaveAttribute(
      'href',
      `/goals/${GOAL_ID}`,
    );
  });

  it('shows an empty page when the requested page is past the end', async () => {
    getGoalMock.mockResolvedValue(makeGoal());
    listMilestonesMock.mockResolvedValue({ items: [], total: 0, limit: 100, offset: 0 });
    listTasksMock.mockResolvedValue({ items: [], total: 150, limit: 100, offset: 400 });

    render(await renderPage(GOAL_ID, Promise.resolve({ tasksPage: '5' })));

    expect(listTasksMock).toHaveBeenCalledWith('user-1', {
      goalId: GOAL_ID,
      limit: 100,
      offset: 400,
    });
    expect(screen.getByText('This page is empty.')).toBeVisible();
    expect(screen.getByText('Page 5 is empty.')).toBeVisible();
    expect(taskListMock).not.toHaveBeenCalled();
  });
});
