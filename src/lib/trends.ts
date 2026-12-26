import type { TrendPoint, Trends } from './domain';

export type TrendTask = {
  createdAt: Date | string;
  isComplete: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDateKey(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new RangeError('Invalid ISO date.');
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new RangeError('Invalid ISO date.');
  }

  return date;
}

function toDateKey(value: Date | string): string | null {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

export function buildDateRange(today: string, days: number): string[] {
  const end = parseDateKey(today);
  const count = Math.max(0, Math.trunc(days));
  const dates: string[] = [];

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    dates.push(new Date(end.getTime() - offset * DAY_MS).toISOString().slice(0, 10));
  }

  return dates;
}

export function computeTrend(
  tasks: readonly TrendTask[],
  today: string,
  days: number,
): TrendPoint[] {
  const points = buildDateRange(today, days).map((date) => ({
    date,
    created: 0,
    completed: 0,
  }));
  const buckets = new Map(points.map((point) => [point.date, point]));

  for (const task of tasks) {
    const key = toDateKey(task.createdAt);
    const bucket = key ? buckets.get(key) : undefined;

    if (!bucket) {
      continue;
    }

    bucket.created += 1;

    if (task.isComplete) {
      bucket.completed += 1;
    }
  }

  return points;
}

export function computeTrends(tasks: readonly TrendTask[], today: string): Trends {
  return {
    last7: computeTrend(tasks, today, 7),
    last30: computeTrend(tasks, today, 30),
  };
}
