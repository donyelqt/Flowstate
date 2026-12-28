import { and, asc, count, eq, inArray, max } from 'drizzle-orm';

import { DomainError, isUuid, type MilestoneModule, type Page } from '@/lib/domain';
import { validateMilestoneInput } from '@/lib/goalUtils';
import { parsePagination } from '@/lib/pagination';

import { getDb, type Database } from '../index';
import { goals, milestones, type Milestone } from '../schema';

function assertMilestoneId(milestoneId: string): void {
  if (!isUuid(milestoneId)) {
    throw new DomainError('NOT_FOUND', 'Milestone not found.');
  }
}

async function assertOwnedGoal(db: Database, userId: string, goalId: string): Promise<void> {
  if (!isUuid(goalId)) {
    throw new DomainError('NOT_FOUND', 'Goal not found.');
  }

  const [goal] = await db
    .select({ id: goals.id })
    .from(goals)
    .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
    .limit(1);

  if (!goal) {
    throw new DomainError('NOT_FOUND', 'Goal not found.');
  }
}

function ownedGoalSubquery(db: Database, userId: string) {
  return db
    .select({ id: goals.id })
    .from(goals)
    .where(and(eq(goals.id, milestones.goalId), eq(goals.userId, userId)));
}

const MAX_ORDER_ATTEMPTS = 3;

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { code?: string }).code === '23505'
  );
}

export function createMilestoneModule(db: Database): MilestoneModule {
  return {
    async addMilestone(userId, goalId, input): Promise<Milestone> {
      await assertOwnedGoal(db, userId, goalId);
      const validation = validateMilestoneInput(input);

      if (!validation.success) {
        throw new DomainError(
          'VALIDATION_ERROR',
          'Check the highlighted fields.',
          validation.errors,
        );
      }

      for (let attempt = 0; attempt < MAX_ORDER_ATTEMPTS; attempt += 1) {
        let order: number;

        if (attempt === 0) {
          const rows = await db
            .select({ value: count() })
            .from(milestones)
            .where(eq(milestones.goalId, goalId));
          order = Number(rows[0]?.value ?? 0);
        } else {
          const rows = await db
            .select({ maxOrder: max(milestones.order) })
            .from(milestones)
            .where(eq(milestones.goalId, goalId));
          order = Number(rows[0]?.maxOrder ?? -1) + 1;
        }

        try {
          const [created] = await db
            .insert(milestones)
            .values({ goalId, title: validation.data.title, order })
            .returning();

          if (!created) {
            throw new DomainError('DATABASE_ERROR', 'Could not add milestone.');
          }

          return created;
        } catch (error) {
          if (!isUniqueViolation(error) || attempt === MAX_ORDER_ATTEMPTS - 1) {
            throw error;
          }
        }
      }

      throw new DomainError('DATABASE_ERROR', 'Could not add milestone.');
    },

    async listMilestones(userId, goalId, query): Promise<Page<Milestone>> {
      await assertOwnedGoal(db, userId, goalId);
      const pagination = parsePagination(query);
      const rows = await db
        .select()
        .from(milestones)
        .where(eq(milestones.goalId, goalId))
        .orderBy(asc(milestones.order), asc(milestones.id))
        .limit(pagination.limit)
        .offset(pagination.offset);
      const totalRows = await db
        .select({ value: count() })
        .from(milestones)
        .where(eq(milestones.goalId, goalId));

      return {
        items: rows,
        total: Number(totalRows[0]?.value ?? 0),
        ...pagination,
      };
    },

    async setMilestoneComplete(userId, milestoneId, isComplete): Promise<Milestone> {
      assertMilestoneId(milestoneId);
      const [owned] = await db
        .select({ id: milestones.id })
        .from(milestones)
        .innerJoin(goals, eq(milestones.goalId, goals.id))
        .where(and(eq(milestones.id, milestoneId), eq(goals.userId, userId)))
        .limit(1);

      if (!owned) {
        throw new DomainError('NOT_FOUND', 'Milestone not found.');
      }

      const [updated] = await db
        .update(milestones)
        .set({ isComplete })
        .where(
          and(
            eq(milestones.id, milestoneId),
            inArray(milestones.goalId, ownedGoalSubquery(db, userId)),
          ),
        )
        .returning();

      if (!updated) {
        throw new DomainError('NOT_FOUND', 'Milestone not found.');
      }

      return updated;
    },
  };
}

function getDefaultMilestoneModule() {
  return createMilestoneModule(getDb());
}

export const milestoneModule: MilestoneModule = {
  addMilestone: (userId, goalId, input) =>
    getDefaultMilestoneModule().addMilestone(userId, goalId, input),
  listMilestones: (userId, goalId, query) =>
    getDefaultMilestoneModule().listMilestones(userId, goalId, query),
  setMilestoneComplete: (userId, milestoneId, isComplete) =>
    getDefaultMilestoneModule().setMilestoneComplete(userId, milestoneId, isComplete),
};
