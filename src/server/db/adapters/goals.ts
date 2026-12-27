import { and, asc, count, desc, eq } from 'drizzle-orm';

import {
  DomainError,
  isUuid,
  type GoalModule,
  type GoalQuery,
  type Page,
} from '@/lib/domain';
import { validateGoalInput, validateGoalUpdate } from '@/lib/goalUtils';
import { parsePagination } from '@/lib/pagination';

import { getDb, type Database } from '../index';
import { goals, type Goal } from '../schema';

function assertGoalId(goalId: string): void {
  if (!isUuid(goalId)) {
    throw new DomainError('NOT_FOUND', 'Goal not found.');
  }
}

function getGoalFilter(userId: string, query?: GoalQuery) {
  const filters = [eq(goals.userId, userId)];

  if (query?.status === 'active' || query?.status === 'completed') {
    filters.push(eq(goals.status, query.status));
  }

  return and(...filters);
}

export function createGoalModule(db: Database): GoalModule {
  return {
    async createGoal(userId, input): Promise<Goal> {
      const validation = validateGoalInput(input);

      if (!validation.success) {
        throw new DomainError(
          'VALIDATION_ERROR',
          'Check the highlighted fields.',
          validation.errors,
        );
      }

      const [created] = await db
        .insert(goals)
        .values({
          userId,
          title: validation.data.title,
          description: validation.data.description,
          deadline: validation.data.deadline,
        })
        .returning();

      if (!created) {
        throw new DomainError('DATABASE_ERROR', 'Could not create goal.');
      }

      return created;
    },

    async getGoal(userId, goalId): Promise<Goal> {
      assertGoalId(goalId);

      const [goal] = await db
        .select()
        .from(goals)
        .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
        .limit(1);

      if (!goal) {
        throw new DomainError('NOT_FOUND', 'Goal not found.');
      }

      return goal;
    },

    async listGoals(userId, query): Promise<Page<Goal>> {
      const pagination = parsePagination(query);
      const where = getGoalFilter(userId, query);
      const [rows, totalRows] = await Promise.all([
        db
          .select()
          .from(goals)
          .where(where)
          .orderBy(desc(goals.createdAt), asc(goals.id))
          .limit(pagination.limit)
          .offset(pagination.offset),
        db
          .select({ value: count() })
          .from(goals)
          .where(where),
      ]);

      return {
        items: rows,
        total: Number(totalRows[0]?.value ?? 0),
        ...pagination,
      };
    },

    async updateGoal(userId, goalId, input): Promise<Goal> {
      assertGoalId(goalId);
      const validation = validateGoalUpdate(input);

      if (!validation.success) {
        throw new DomainError(
          'VALIDATION_ERROR',
          'Check the highlighted fields.',
          validation.errors,
        );
      }

      const [updated] = await db
        .update(goals)
        .set(validation.data)
        .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
        .returning();

      if (!updated) {
        throw new DomainError('NOT_FOUND', 'Goal not found.');
      }

      return updated;
    },

    async deleteGoal(userId, goalId): Promise<void> {
      assertGoalId(goalId);

      const [deleted] = await db
        .delete(goals)
        .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
        .returning({ id: goals.id });

      if (!deleted) {
        throw new DomainError('NOT_FOUND', 'Goal not found.');
      }
    },
  };
}

function getDefaultGoalModule() {
  return createGoalModule(getDb());
}

export const goalModule: GoalModule = {
  createGoal: (userId, input) => getDefaultGoalModule().createGoal(userId, input),
  getGoal: (userId, goalId) => getDefaultGoalModule().getGoal(userId, goalId),
  listGoals: (userId, query) => getDefaultGoalModule().listGoals(userId, query),
  updateGoal: (userId, goalId, input) => getDefaultGoalModule().updateGoal(userId, goalId, input),
  deleteGoal: (userId, goalId) => getDefaultGoalModule().deleteGoal(userId, goalId),
};
