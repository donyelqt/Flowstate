import { and, eq, isNotNull, lte } from 'drizzle-orm';

import { buildDailyPlan } from '@/lib/dailyPlan';
import {
  DomainError,
  type DailyPlanModule,
  type Page,
} from '@/lib/domain';
import { isIsoDate } from '@/lib/goalUtils';
import { parsePagination } from '@/lib/pagination';

import { getDb, type Database } from '../index';
import { goals, tasks, type Task } from '../schema';

export function createDailyPlanModule(db: Database): DailyPlanModule {
  return {
    async buildDailyPlan(userId, today, query): Promise<Page<Task>> {
      if (!isIsoDate(today)) {
        throw new DomainError('VALIDATION_ERROR', 'Enter a valid date.');
      }

      const pagination = parsePagination(query);
      const rows = await db
        .select()
        .from(tasks)
        .innerJoin(goals, eq(tasks.goalId, goals.id))
        .where(
          and(
            eq(goals.userId, userId),
            eq(tasks.isComplete, false),
            isNotNull(tasks.dueDate),
            lte(tasks.dueDate, today),
          ),
        );
      const ordered = buildDailyPlan(
        rows.map((row) => row.tasks),
        today,
      );

      return {
        items: ordered.slice(pagination.offset, pagination.offset + pagination.limit),
        total: ordered.length,
        ...pagination,
      };
    },
  };
}

function getDefaultDailyPlanModule() {
  return createDailyPlanModule(getDb());
}

export const dailyPlanModule: DailyPlanModule = {
  buildDailyPlan: (userId, today, query) =>
    getDefaultDailyPlanModule().buildDailyPlan(userId, today, query),
};
