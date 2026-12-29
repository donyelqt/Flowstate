import { describe, expect, it } from 'vitest';

import {
  buildDailyPlan,
  getTodayIsoDate,
  isTaskDueForPlan,
  type DailyPlanTask,
} from '@/lib/dailyPlan';

function task(overrides: Partial<DailyPlanTask> & { id: string }): DailyPlanTask {
  return {
    title: overrides.id,
    dueDate: '2026-12-26',
    priority: 'medium',
    isComplete: false,
    ...overrides,
  };
}

describe('getTodayIsoDate', () => {
  it('formats a date as an ISO calendar day', () => {
    expect(getTodayIsoDate(new Date('2026-12-26T23:59:59.000Z'))).toBe('2026-12-26');
  });
});

describe('isTaskDueForPlan', () => {
  it('includes incomplete tasks due today or overdue only', () => {
    const today = '2026-12-26';

    expect(isTaskDueForPlan({ dueDate: '2026-12-26', isComplete: false }, today)).toBe(true);
    expect(isTaskDueForPlan({ dueDate: '2026-12-20', isComplete: false }, today)).toBe(true);
    expect(isTaskDueForPlan({ dueDate: '2026-12-27', isComplete: false }, today)).toBe(false);
    expect(isTaskDueForPlan({ dueDate: null, isComplete: false }, today)).toBe(false);
    expect(isTaskDueForPlan({ dueDate: '2026-12-26', isComplete: true }, today)).toBe(false);
  });
});

describe('buildDailyPlan', () => {
  it('filters and orders by priority, due date, title, then id', () => {
    const tasks = [
      task({ id: 'low', priority: 'low', dueDate: '2026-12-20' }),
      task({ id: 'future', priority: 'high', dueDate: '2026-12-27' }),
      task({ id: 'done', priority: 'high', isComplete: true }),
      task({ id: 'high-b', priority: 'high', dueDate: '2026-12-26', title: 'Beta' }),
      task({ id: 'high-a', priority: 'high', dueDate: '2026-12-26', title: 'Alpha' }),
      task({ id: 'high-overdue', priority: 'high', dueDate: '2026-12-25' }),
      task({ id: 'medium', priority: 'medium' }),
      task({ id: 'b', priority: 'low', dueDate: '2026-12-24', title: 'Same' }),
      task({ id: 'a', priority: 'low', dueDate: '2026-12-24', title: 'Same' }),
    ];

    expect(buildDailyPlan(tasks, '2026-12-26').map((item) => item.id)).toEqual([
      'high-overdue',
      'high-a',
      'high-b',
      'medium',
      'low',
      'a',
      'b',
    ]);
    expect(tasks[0].id).toBe('low');
  });

  it('breaks priority ties with due date, then title, then id', () => {
    const tasks = [
      task({ id: 'overdue', priority: 'high', dueDate: '2026-12-20', title: 'Z' }),
      task({ id: 'no-title', priority: 'high', dueDate: '2026-12-26', title: undefined }),
      task({ id: 'today', priority: 'high', dueDate: '2026-12-26', title: 'A' }),
      task({ id: 'title-b', priority: 'high', dueDate: '2026-12-26', title: 'B' }),
    ];

    expect(buildDailyPlan(tasks, '2026-12-26').map((item) => item.id)).toEqual([
      'overdue',
      'no-title',
      'today',
      'title-b',
    ]);
  });

  it('returns an empty list when nothing is due', () => {
    expect(buildDailyPlan([], '2026-12-26')).toEqual([]);
  });
});
