import type { TrendPoint, Trends } from './domain';

export type TrendTask = {
  createdAt: Date | string;
  isComplete: boolean;
};

export type DailyCount = {
  date: string;
  created: number;
  completed: number;
};

export type DailyCountRow = {
  day: string;
  created: number;
  completed: number;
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

export function startOfDaysAgo(today: string, days: number): Date {
  const start = new Date(`${today}T00:00:00Z`);
  start.setDate(start.getDate() - (days - 1));
  return start;
}

function dailyCountsFromTasks(tasks: readonly TrendTask[]): DailyCount[] {
  const counts = new Map<string, DailyCount>();

  for (const task of tasks) {
    const key = toDateKey(task.createdAt);

    if (!key) {
      continue;
    }

    const entry = counts.get(key) ?? { date: key, created: 0, completed: 0 };
    entry.created += 1;

    if (task.isComplete) {
      entry.completed += 1;
    }

    counts.set(key, entry);
  }

  return [...counts.values()];
}

function fillCounts(dates: readonly string[], counts: readonly DailyCount[]): TrendPoint[] {
  const byDate = new Map(counts.map((count) => [count.date, count]));

  return dates.map((date) => {
    const entry = byDate.get(date);
    return {
      date,
      created: entry?.created ?? 0,
      completed: entry?.completed ?? 0,
    };
  });
}

export function computeTrend(
  tasks: readonly TrendTask[],
  today: string,
  days: number,
): TrendPoint[] {
  return fillCounts(buildDateRange(today, days), dailyCountsFromTasks(tasks));
}

export function computeTrendsFromDaily(counts: readonly DailyCount[], today: string): Trends {
  return {
    last7: fillCounts(buildDateRange(today, 7), counts),
    last30: fillCounts(buildDateRange(today, 30), counts),
  };
}

export function trendsFromDailyRows(rows: readonly DailyCountRow[], today: string): Trends {
  return computeTrendsFromDaily(
    rows.map((row) => ({
      date: row.day,
      created: row.created,
      completed: row.completed,
    })),
    today,
  );
}

export function computeTrends(tasks: readonly TrendTask[], today: string): Trends {
  return computeTrendsFromDaily(dailyCountsFromTasks(tasks), today);
}
