import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ReactElement } from 'react';

import { render as baseRender, screen } from '@testing-library/react';

import { ToastProvider } from '@/components/Toaster';

const render = (ui: ReactElement) => baseRender(<ToastProvider>{ui}</ToastProvider>);

const { getTodayIsoDateMock } = vi.hoisted(() => ({
  getTodayIsoDateMock: vi.fn(() => '2026-12-26'),
}));

vi.mock('@/lib/dailyPlan', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/dailyPlan')>();

  return {
    ...actual,
    getTodayIsoDate: getTodayIsoDateMock,
  };
});

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/server/session', () => ({
  requirePageUserId: vi.fn().mockResolvedValue('user-1'),
}));

const { buildDailyPlanMock } = vi.hoisted(() => ({
  buildDailyPlanMock: vi.fn(),
}));

vi.mock('@/server/db/adapters/dailyPlan', () => ({
  dailyPlanModule: { buildDailyPlan: buildDailyPlanMock },
}));

vi.mock('@/server/actions/tasks', () => ({
  createTaskAction: vi.fn(),
  listTasksAction: vi.fn(),
  updateTaskAction: vi.fn(),
  toggleTaskCompleteAction: vi.fn(),
}));

import DailyPage from '@/app/(protected)/daily/page';
import type { Task } from '@/server/db/schema';

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    goalId: '22222222-2222-4222-8222-222222222222',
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

describe('DailyPage', () => {
  beforeEach(() => {
    buildDailyPlanMock.mockReset();
  });

  it('shows today tasks in priority order', async () => {
    const highTask = makeTask({
      id: '33333333-3333-4333-8333-333333333333',
      title: 'Fix bug',
      priority: 'high',
    });
    const mediumTask = makeTask({ title: 'Write docs', priority: 'medium' });
    buildDailyPlanMock.mockResolvedValue({
      items: [highTask, mediumTask],
      total: 2,
      limit: 100,
      offset: 0,
    });

    render(await DailyPage());

    expect(buildDailyPlanMock).toHaveBeenCalledWith('user-1', '2026-12-26', { limit: 100 });
    expect(screen.getByRole('heading', { level: 1, name: 'Daily plan' })).toBeVisible();
    expect(
      screen.getByText('2 tasks are due today or earlier, ordered by priority.'),
    ).toBeVisible();
    const items = screen.getAllByRole('listitem').map((item) => item.textContent ?? '');
    expect(items).toHaveLength(2);
    expect(items[0]).toContain('Fix bug');
    expect(items[1]).toContain('Write docs');
    expect(screen.getByText('High')).toBeVisible();
    expect(screen.getByText('Medium')).toBeVisible();
  });

  it('renders the clear-day empty state when nothing is due', async () => {
    buildDailyPlanMock.mockResolvedValue({ items: [], total: 0, limit: 100, offset: 0 });

    render(await DailyPage());

    expect(screen.getByText('0 tasks are due today or earlier, ordered by priority.')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Your day is clear.' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Create a task' })).toHaveAttribute(
      'href',
      '/tasks/new',
    );
  });

  it('shows an error state when the daily plan fails to load', async () => {
    buildDailyPlanMock.mockRejectedValue(new Error('database offline'));

    render(await DailyPage());

    expect(screen.getByRole('heading', { name: 'Your daily plan could not load.' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load your daily plan. Try again.');
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/daily');
  });
});

