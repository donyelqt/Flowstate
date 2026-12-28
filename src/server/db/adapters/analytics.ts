import { and, count, eq, gte, sql } from 'drizzle-orm';

import { computeDashboardSummaryFromCounts } from '@/lib/analytics';
import { DomainError, type AnalyticsData } from '@/lib/domain';
import { isIsoDate } from '@/lib/goalUtils';
import { computeTrendsFromDaily } from '@/lib/trends';

import { getDb, type Database } from '../index';
import { goals, tasks } from '../schema';

function startOfDaysAgo(today: string, days: number): Date {
  const [year, month, day] = today.split('-').map(Number);

  return new Date(Date.UTC(year, month - 1, day - (days - 1)));
}

export function createAnalyticsModule(db: Database) {
  return {
    async computeDashboardAndTrends(userId: string, today: string): Promise<AnalyticsData> {
      if (!isIsoDate(today)) {
        throw new DomainError('VALIDATION_ERROR', 'Enter a valid date.');
      }

      const since = startOfDaysAgo(today, 30);

      const [goalRows, taskStats, dailyRows] = await Promise.all([
        db.select({ value: count() }).from(goals).where(eq(goals.userId, userId)),
        db
          .select({
            total: sql<number>`count(*)::int`,
            completed: sql<number>`count(*) filter (where ${tasks.isComplete})::int`,
          })
          .from(tasks)
          .innerJoin(goals, eq(tasks.goalId, goals.id))
          .where(eq(goals.userId, userId)),
        db
          .select({
            day: sql<string>`((tasks.created_at at time zone 'UTC')::date)::text`,
            created: sql<number>`count(*)::int`,
            completed: sql<number>`count(*) filter (where ${tasks.isComplete})::int`,
          })
          .from(tasks)
          .innerJoin(goals, eq(tasks.goalId, goals.id))
          .where(and(eq(goals.userId, userId), gte(tasks.createdAt, since)))
          .groupBy(sql`1`),
      ]);

      const stats = taskStats[0];

      return {
        summary: computeDashboardSummaryFromCounts({
          totalGoals: Number(goalRows[0]?.value ?? 0),
          totalTasks: stats?.total ?? 0,
          completedTasks: stats?.completed ?? 0,
        }),
        trends: computeTrendsFromDaily(
          dailyRows.map((row) => ({
            date: row.day,
            created: row.created,
            completed: row.completed,
          })),
          today,
        ),
      };
    },
  };
}

function getDefaultAnalyticsModule() {
  return createAnalyticsModule(getDb());
}

export const analyticsModule = {
  computeDashboardAndTrends: (userId: string, today: string) =>
    getDefaultAnalyticsModule().computeDashboardAndTrends(userId, today),
};
