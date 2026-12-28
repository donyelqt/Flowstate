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

type InsertMilestoneRow = MilestoneRow & { owned_id: string | null };

type PendingMilestoneAdd = {
  userId: string;
  goalId: string;
  title: string;
  resolve: (milestone: Milestone) => void;
  reject: (error: unknown) => void;
};

type MilestoneBatchQueue = {
  items: PendingMilestoneAdd[];
  timer: ReturnType<typeof setTimeout> | null;
};

const BATCH_DELAY_MS = 5;
const batchQueues = new WeakMap<Database, MilestoneBatchQueue>();

async function addMilestoneBatch(
  db: Database,
  userId: string,
  goalId: string,
  payload: string,
  count: number,
): Promise<Milestone[]> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    try {
      const rows = await db.execute<InsertMilestoneRow>(sql`
        WITH owned_goal AS (
          SELECT id
          FROM goals
          WHERE id = ${goalId} AND user_id = ${userId}
          LIMIT 1
        ),
        next_order AS (
          SELECT COALESCE(MAX("order"), -1) + 1 AS start
          FROM milestones
          WHERE goal_id = ${goalId}
        ),
        input AS (
          SELECT idx, title
          FROM jsonb_to_recordset(${payload}::jsonb) AS input(idx int, title text)
        ),
        inserted AS (
          INSERT INTO milestones (goal_id, title, "order")
          SELECT owned_goal.id, input.title, next_order.start + input.idx
          FROM owned_goal
          CROSS JOIN next_order
          CROSS JOIN input
          RETURNING milestones.*
        )
        SELECT owned_goal.id AS owned_id, inserted.*
        FROM owned_goal
        LEFT JOIN inserted ON true
        ORDER BY inserted."order"
      `);

      if (rows.length === 0) {
        throw new DomainError('NOT_FOUND', 'Goal not found.');
      }

      const created: Milestone[] = [];
      for (const row of rows) {
        if (!isMilestoneRow(row)) {
          throw new DomainError('DATABASE_ERROR', 'Could not add milestone.');
        }
        created.push(mapMilestone(row));
      }

      if (created.length !== count) {
        throw new DomainError('DATABASE_ERROR', 'Could not add milestone.');
      }

      return created;
    } catch (error) {
      if (isForeignKeyViolation(error)) {
        throw new DomainError('NOT_FOUND', 'Goal not found.');
      }

      if (isUniqueViolation(error)) {
        if (attempt < 19) {
          continue;
        }

        throw new DomainError('CONFLICT', 'Could not add milestone.');
      }

      throw error;
    }
  }

  throw new DomainError('CONFLICT', 'Could not add milestone.');
}

async function flushMilestoneBatch(db: Database, items: PendingMilestoneAdd[]): Promise<void> {
  const groups = new Map<string, PendingMilestoneAdd[]>();

  for (const item of items) {
    const key = `${item.userId}\u0000${item.goalId}`;
    const group = groups.get(key);

    if (group) {
      group.push(item);
    } else {
      groups.set(key, [item]);
    }
  }

  await Promise.all(
    Array.from(groups.values(), async (group) => {
      try {
        const { userId, goalId } = group[0];
        const payload = JSON.stringify(group.map((item, idx) => ({ idx, title: item.title })));
        const created = await addMilestoneBatch(db, userId, goalId, payload, group.length);

        group.forEach((item, idx) => item.resolve(created[idx]));
      } catch (error) {
        for (const item of group) {
          item.reject(error);
        }
      }
    }),
  );
}

function enqueueMilestoneAdd(
  db: Database,
  userId: string,
  goalId: string,
  title: string,
): Promise<Milestone> {
  return new Promise((resolve, reject) => {
    let queue = batchQueues.get(db);

    if (!queue) {
      queue = { items: [], timer: null };
      batchQueues.set(db, queue);
    }

    queue.items.push({ userId, goalId, title, resolve, reject });

    if (queue.timer === null) {
      queue.timer = setTimeout(() => {
        queue.timer = null;
        const items = queue.items;
        queue.items = [];
        void flushMilestoneBatch(db, items);
      }, BATCH_DELAY_MS);
    }
  });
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

      return enqueueMilestoneAdd(db, userId, goalId, validation.data.title);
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
