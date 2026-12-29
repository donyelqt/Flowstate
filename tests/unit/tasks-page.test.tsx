import type { ReactElement } from 'react';

import { render as baseRender, screen } from '@testing-library/react';

import { ToastProvider } from '@/components/Toaster';

const render = (ui: ReactElement) => baseRender(<ToastProvider>{ui}</ToastProvider>);
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { requirePageUserIdMock, listTasksMock } = vi.hoisted(() => ({
  requirePageUserIdMock: vi.fn(),
  listTasksMock: vi.fn(),
}));

vi.mock('@/server/session', () => ({
  requirePageUserId: requirePageUserIdMock,
}));

vi.mock('@/server/db/adapters/tasks', () => ({
  taskModule: { listTasks: listTasksMock },
}));

vi.mock('@/server/actions/tasks', () => ({
  createTaskAction: vi.fn(),
  listTasksAction: vi.fn(),
  updateTaskAction: vi.fn(),
  toggleTaskCompleteAction: vi.fn(),
}));

import TasksPage from '@/app/(protected)/tasks/page';
import type { Task } from '@/server/db/schema';

const GOAL_ID = '11111111-1111-4111-8111-111111111111';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    goalId: GOAL_ID,
    milestoneId: null,
    title: 'Write docs',
    description: null,
    priority: 'medium',
    dueDate: '2026-12-26',
    isComplete: false,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  };
}

function renderPage(params: Record<string, string | string[]> = {}) {
  return TasksPage({ searchParams: Promise.resolve(params) });
}

describe('TasksPage', () => {
  beforeEach(() => {
    requirePageUserIdMock.mockReset();
    requirePageUserIdMock.mockResolvedValue('user-1');
    listTasksMock.mockReset();
  });

  it('lists tasks with status filters and marks All as current by default', async () => {
    listTasksMock.mockResolvedValue({
      items: [makeTask(), makeTask({ id: '44444444-4444-4444-8444-444444444444', title: 'Ship' })],
      total: 2,
      limit: 50,
      offset: 0,
    });

    render(await renderPage());

    expect(listTasksMock).toHaveBeenCalledWith('user-1', {
      goalId: undefined,
      isComplete: undefined,
      limit: 50,
      offset: 0,
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Tasks' })).toBeVisible();
    expect(screen.getByText('2 tasks in view.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'All' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute(
      'href',
      '/tasks?isComplete=false',
    );
    expect(screen.getByRole('link', { name: 'Completed' })).toHaveAttribute(
      'href',
      '/tasks?isComplete=true',
    );
    expect(screen.getByText('Write docs')).toBeVisible();
    expect(screen.getByText('Ship')).toBeVisible();
  });

  it('passes goal and completion filters and uses filtered copy', async () => {
    listTasksMock.mockResolvedValue({
      items: [makeTask({ isComplete: true })],
      total: 1,
      limit: 50,
      offset: 0,
    });

    const { unmount } = render(
      await renderPage({ goalId: [GOAL_ID, 'ignored'], isComplete: 'true' }),
    );

    expect(listTasksMock).toHaveBeenCalledWith('user-1', {
      goalId: GOAL_ID,
      isComplete: true,
      limit: 50,
      offset: 0,
    });
    expect(screen.getByText('1 completed task.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Completed' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    unmount();

    listTasksMock.mockResolvedValue({ items: [], total: 0, limit: 50, offset: 0 });
    render(await renderPage({ isComplete: 'false' }));

    expect(listTasksMock).toHaveBeenLastCalledWith('user-1', {
      goalId: undefined,
      isComplete: false,
      limit: 50,
      offset: 0,
    });
    expect(screen.getByText('0 open tasks.')).toBeVisible();
  });

  it('shows an empty state for an empty view', async () => {
    listTasksMock.mockResolvedValue({ items: [], total: 0, limit: 50, offset: 0 });

    render(await renderPage());

    expect(screen.getByRole('heading', { name: 'No tasks in this view.' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Create a task' })).toHaveAttribute(
      'href',
      '/tasks/new',
    );
  });

  it('ignores unknown completion filters', async () => {
    listTasksMock.mockResolvedValue({ items: [], total: 0, limit: 50, offset: 0 });

    render(await renderPage({ isComplete: 'maybe' }));

    expect(listTasksMock).toHaveBeenCalledWith('user-1', {
      goalId: undefined,
      isComplete: undefined,
      limit: 50,
      offset: 0,
    });
  });

  it('shows an error state when tasks cannot load', async () => {
    listTasksMock.mockRejectedValue(new Error('database offline'));

    render(await renderPage());

    expect(screen.getByRole('heading', { name: 'Tasks could not load.' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load tasks. Try again.');
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/tasks');
  });
});
