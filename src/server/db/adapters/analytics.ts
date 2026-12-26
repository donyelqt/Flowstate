import { count, eq } from 'drizzle-orm';

import { computeDashboardSummary } from '@/lib/analytics';
import {
  DomainError,
  type AnalyticsModule,
  type DashboardSummary,
  type Trends,
} from '@/lib/domain';
import { isIsoDate } from '@/lib/goalUtils';
import { computeTrends as computeTaskTrends } from '@/lib/trends';

import { getDb, type Database } from '../index';
import { goals, tasks } from '../schema';

export function createAnalyticsModule(db: Database): AnalyticsModule {
  return {
    async computeDashboard(userId): Promise<DashboardSummary> {
      const goalRows = await db
        .select({ value: count() })
        .from(goals)
        .where(eq(goals.userId, userId));
      const taskRows = await db
        .select()
        .from(tasks)
        .innerJoin(goals, eq(tasks.goalId, goals.id))
        .where(eq(goals.userId, userId));

      return computeDashboardSummary({
        totalGoals: Number(goalRows[0]?.value ?? 0),
        tasks: taskRows.map((row) => row.tasks),
      });
    },

    async computeTrends(userId, today): Promise<Trends> {
      if (!isIsoDate(today)) {
        throw new DomainError('VALIDATION_ERROR', 'Enter a valid date.');
      }

      const taskRows = await db
        .select()
        .from(tasks)
        .innerJoin(goals, eq(tasks.goalId, goals.id))
        .where(eq(goals.userId, userId));

      return computeTaskTrends(
        taskRows.map((row) => row.tasks),
        today,
      );
    },
  };
}

function getDefaultAnalyticsModule() {
  return createAnalyticsModule(getDb());
}

export const analyticsModule: AnalyticsModule = {
  computeDashboard: (userId) => getDefaultAnalyticsModule().computeDashboard(userId),
  computeTrends: (userId, today) => getDefaultAnalyticsModule().computeTrends(userId, today),
};
