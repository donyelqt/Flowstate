import type { ReactElement } from 'react';

import { render as baseRender, screen } from '@testing-library/react';

import { ToastProvider } from '@/components/Toaster';

const render = (ui: ReactElement) => baseRender(<ToastProvider>{ui}</ToastProvider>);
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { buildDailyPlanMock } = vi.hoisted(() => ({
  buildDailyPlanMock: vi.fn(),
}));

vi.mock('@/server/session', () => ({
  requirePageUserId: vi.fn().mockResolvedValue('user-1'),
}));

vi.mock('@/lib/dailyPlan', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/dailyPlan')>();

  return {
    ...actual,
    getTodayIsoDate: () => '2026-12-26',
  };
});

vi.mock('@/server/db/adapters/dailyPlan', () => ({
  dailyPlanModule: { buildDailyPlan: buildDailyPlanMock },
}));

vi.mock('@/server/actions/tasks', () => ({
  createTaskAction: vi.fn(),
  listTasksAction: vi.fn(),
  updateTaskAction: vi.fn(),
  toggleTaskCompleteAction: vi.fn(),
}));

import OverviewPage from '@/app/(protected)/overview/page';
import type { Task } from '@/server/db/schema';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: '33333333-3333-4333-8333-333333333333',
    goalId: '22222222-2222-4222-8222-222222222222',
    milestoneId: null,
    title: 'Write docs',
    description: null,
    priority: 'high',
    dueDate: '2026-12-26',
    isComplete: false,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  };
}

describe('OverviewPage', () => {
  beforeEach(() => {
    buildDailyPlanMock.mockReset();
  });

  it('shows the due count, preview tasks, and glossary', async () => {
    buildDailyPlanMock.mockResolvedValue({
      items: [makeTask()],
      total: 3,
      limit: 5,
      offset: 0,
    });

    render(await OverviewPage());

    expect(buildDailyPlanMock).toHaveBeenCalledWith('user-1', '2026-12-26', { limit: 5 });
    expect(screen.getByRole('heading', { level: 1, name: 'Flowstate' })).toBeVisible();
    expect(screen.getByText('3 due today')).toBeVisible();
    expect(screen.getByText('Write docs')).toBeVisible();
    expect(screen.getByRole('link', { name: 'View full daily plan' })).toHaveAttribute(
      'href',
      '/daily',
    );
    expect(screen.getByText('An outcome with a deadline.')).toBeVisible();
  });

  it('shows the clear-day empty state when nothing is due', async () => {
    buildDailyPlanMock.mockResolvedValue({ items: [], total: 0, limit: 5, offset: 0 });

    render(await OverviewPage());

    expect(screen.getByText('0 due today')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Your day is clear.' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Create a goal' })).toHaveAttribute('href', '/goals');
  });

  it('shows a recoverable error state when the plan fails to load', async () => {
    buildDailyPlanMock.mockRejectedValue(new Error('database offline'));

    render(await OverviewPage());

    expect(screen.getByText('0 due today')).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent("Could not load today's plan. Try again.");
    expect(screen.getByRole('link', { name: 'Open daily plan' })).toHaveAttribute('href', '/daily');
  });
});
