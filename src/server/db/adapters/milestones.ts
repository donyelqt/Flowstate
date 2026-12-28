import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';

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

type MilestoneRow = {
  id: string;
  goal_id: string;
  title: string;
  order: number;
  is_complete: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function firstRow(result: unknown): unknown {
  if (Array.isArray(result)) return result[0];
  if (isRecord(result) && Array.isArray(result.rows)) return result.rows[0];
  return undefined;
}

function isMilestoneRow(value: unknown): value is MilestoneRow {
  if (!isRecord(value)) return false;

  return (
    typeof value.id === 'string' &&
    typeof value.goal_id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.order === 'number' &&
    typeof value.is_complete === 'boolean'
  );
}

function mapMilestone(row: MilestoneRow): Milestone {
  return {
    id: row.id,
    goalId: row.goal_id,
    title: row.title,
    order: row.order,
    isComplete: row.is_complete,
  };
}

function errorCode(value: unknown): string | undefined {
  if (!isRecord(value)) return undefined;

  const code = value.code;
  if (typeof code === 'string') return code;

  const cause = value.cause;
  if (isRecord(cause) && typeof cause.code === 'string') return cause.code;

  return undefined;
}

function isUniqueViolation(error: unknown): boolean {
  return errorCode(error) === '23505';
}

function isForeignKeyViolation(error: unknown): boolean {
  return errorCode(error) === '23503';
}

async function addMilestoneOrdered(
  db: Database,
  userId: string,
  goalId: string,
  title: string,
): Promise<Milestone> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const [goal] = await db
      .select({ id: goals.id })
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.userId, userId)))
      .limit(1);

    if (!goal) {
      throw new DomainError('NOT_FOUND', 'Goal not found.');
    }

    try {
      const rows = await db.execute<MilestoneRow>(sql`
        INSERT INTO milestones (goal_id, title, "order")
        SELECT ${goalId}, ${title}, COALESCE(MAX(m."order"), -1) + 1
        FROM milestones m
        WHERE m.goal_id = ${goalId}
        RETURNING milestones.*
      `);

      const row = firstRow(rows);
      if (!isMilestoneRow(row)) {
        throw new DomainError('DATABASE_ERROR', 'Could not add milestone.');
      }

      return mapMilestone(row);
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new DomainError('NOT_FOUND', 'Goal not found.');
      }

      if (isUniqueViolation(error)) {
        if (attempt < 19) {
          await new Promise((resolve) => setTimeout(resolve, 0));
          continue;
        }

        throw new DomainError('CONFLICT', 'Could not add milestone.');
      }

      throw error;
    }
  }

  throw new DomainError('CONFLICT', 'Could not add milestone.');
}

export function createMilestoneModule(db: Database): MilestoneModule {
  return {
    async addMilestone(userId, goalId, input): Promise<Milestone> {
      const validation = validateMilestoneInput(input);

      if (!validation.success) {
        throw new DomainError(
          'VALIDATION_ERROR',
          'Check the highlighted fields.',
          validation.errors,
        );
      }

      if (!isUuid(goalId)) {
        throw new DomainError('NOT_FOUND', 'Goal not found.');
      }

      return addMilestoneOrdered(db, userId, goalId, validation.data.title);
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
