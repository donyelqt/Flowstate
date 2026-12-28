import { describe, expect, it } from 'vitest';

import {
  buildDateRange,
  computeTrend,
  computeTrends,
  computeTrendsFromDaily,
  startOfDaysAgo,
  trendsFromDailyRows,
} from '@/lib/trends';

describe('buildDateRange', () => {
  it('returns inclusive ascending ISO dates ending today', () => {
    expect(buildDateRange('2026-12-26', 3)).toEqual(['2026-12-24', '2026-12-25', '2026-12-26']);
    expect(buildDateRange('2026-01-01', 2)).toEqual(['2025-12-31', '2026-01-01']);
    expect(buildDateRange('2026-12-26', 0)).toEqual([]);
    expect(buildDateRange('2026-12-26', -3)).toEqual([]);
  });

  it('rejects malformed and impossible dates', () => {
    expect(() => buildDateRange('2026-2-3', 2)).toThrow('Invalid ISO date.');
    expect(() => buildDateRange('2026-02-30', 2)).toThrow('Invalid ISO date.');
  });
});

describe('computeTrend', () => {
  const tasks = [
    { createdAt: new Date('2026-12-26T08:00:00.000Z'), isComplete: true },
    { createdAt: '2026-12-26T18:00:00.000Z', isComplete: false },
    { createdAt: '2026-12-25T10:00:00.000Z', isComplete: true },
    { createdAt: '2026-12-19T10:00:00.000Z', isComplete: false },
    { createdAt: '2026-11-27T10:00:00.000Z', isComplete: true },
    { createdAt: 'not-a-date', isComplete: true },
    { createdAt: '2026-12-26', isComplete: true },
  ];

  it('counts created and completed tasks per day within the window', () => {
    const trend = computeTrend(tasks, '2026-12-26', 7);

    expect(trend).toHaveLength(7);
    expect(trend[0]).toEqual({ date: '2026-12-20', created: 0, completed: 0 });
    expect(trend[5]).toEqual({ date: '2026-12-25', created: 1, completed: 1 });
    expect(trend[6]).toEqual({ date: '2026-12-26', created: 3, completed: 2 });
  });
});

describe('computeTrendsFromDaily', () => {
  it('fills missing days and uses aggregate counts', () => {
    const trends = computeTrendsFromDaily(
      [
        { date: '2026-12-25', created: 2, completed: 1 },
        { date: '2026-11-27', created: 1, completed: 1 },
      ],
      '2026-12-26',
    );

    expect(trends.last7[0]).toEqual({ date: '2026-12-20', created: 0, completed: 0 });
    expect(trends.last7[5]).toEqual({ date: '2026-12-25', created: 2, completed: 1 });
    expect(trends.last30[0]).toEqual({ date: '2026-11-27', created: 1, completed: 1 });
    expect(trends.last30).toHaveLength(30);
  });

  it('matches the per-task path for the same input', () => {
    const tasks = [
      { createdAt: '2026-12-26T08:00:00.000Z', isComplete: true },
      { createdAt: '2026-12-26T18:00:00.000Z', isComplete: false },
      { createdAt: '2026-12-25T10:00:00.000Z', isComplete: true },
      { createdAt: '2026-11-27T10:00:00.000Z', isComplete: true },
      { createdAt: '2026-10-01T10:00:00.000Z', isComplete: false },
    ];

    const counts = new Map<string, { date: string; created: number; completed: number }>();

    for (const task of tasks) {
      const date = new Date(task.createdAt).toISOString().slice(0, 10);
      const entry = counts.get(date) ?? { date, created: 0, completed: 0 };
      entry.created += 1;

      if (task.isComplete) {
        entry.completed += 1;
      }

      counts.set(date, entry);
    }

    expect(computeTrendsFromDaily([...counts.values()], '2026-12-26')).toEqual(
      computeTrends(tasks, '2026-12-26'),
    );
  });
});

describe('computeTrends', () => {
  it('returns 7-day and 30-day series', () => {
    const trends = computeTrends(
      [{ createdAt: '2026-11-27T10:00:00.000Z', isComplete: true }],
      '2026-12-26',
    );

    expect(trends.last7).toHaveLength(7);
    expect(trends.last30).toHaveLength(30);
    expect(trends.last7[0]).toEqual({ date: '2026-12-20', created: 0, completed: 0 });
    expect(trends.last30[0]).toEqual({ date: '2026-11-27', created: 1, completed: 1 });
  });
});

describe('startOfDaysAgo and trendsFromDailyRows', () => {
  it('starts at the beginning of the day N days back', () => {
    expect(startOfDaysAgo('2026-12-26', 30).toISOString().slice(0, 10)).toBe('2026-11-27');
  });

  it('maps SQL daily rows to the same series as the per-task path', () => {
    const rows = [
      { day: '2026-12-26', created: 2, completed: 1 },
      { day: '2026-12-25', created: 1, completed: 0 },
    ];
    const tasks = [
      { createdAt: '2026-12-26T08:00:00.000Z', isComplete: true },
      { createdAt: '2026-12-26T18:00:00.000Z', isComplete: false },
      { createdAt: '2026-12-25T10:00:00.000Z', isComplete: false },
    ];

    expect(trendsFromDailyRows(rows, '2026-12-26')).toEqual(computeTrends(tasks, '2026-12-26'));
  });
});
