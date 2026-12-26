import { describe, expect, it } from 'vitest';

import {
  computeCompletionRate,
  computeDashboardSummary,
  formatCompletionRate,
} from '@/lib/analytics';

describe('computeCompletionRate', () => {
  it('divides completed tasks by total tasks', () => {
    expect(computeCompletionRate(1, 4)).toBe(0.25);
    expect(computeCompletionRate(3, 3)).toBe(1);
    expect(computeCompletionRate(0, 5)).toBe(0);
  });

  it('returns zero with no tasks and clamps out-of-range inputs', () => {
    expect(computeCompletionRate(2, 0)).toBe(0);
    expect(computeCompletionRate(5, 4)).toBe(1);
    expect(computeCompletionRate(-2, 4)).toBe(0);
  });
});

describe('computeDashboardSummary', () => {
  it('summarizes goals, tasks, completed tasks, and completion rate', () => {
    expect(
      computeDashboardSummary({
        totalGoals: 3,
        tasks: [{ isComplete: true }, { isComplete: false }, { isComplete: true }],
      }),
    ).toEqual({
      totalGoals: 3,
      totalTasks: 3,
      completedTasks: 2,
      completionRate: 2 / 3,
    });
  });

  it('handles an empty task list', () => {
    expect(computeDashboardSummary({ totalGoals: 0, tasks: [] })).toEqual({
      totalGoals: 0,
      totalTasks: 0,
      completedTasks: 0,
      completionRate: 0,
    });
  });
});

describe('formatCompletionRate', () => {
  it('formats a rate as a whole percentage and clamps bounds', () => {
    expect(formatCompletionRate(0.5)).toBe('50%');
    expect(formatCompletionRate(0.667)).toBe('67%');
    expect(formatCompletionRate(-1)).toBe('0%');
    expect(formatCompletionRate(2)).toBe('100%');
  });
});
