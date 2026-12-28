import { and, asc, count, desc, eq, inArray } from 'drizzle-orm';

import { DomainError, isUuid, type Page, type TaskModule, type TaskQuery } from '@/lib/domain';
import { parsePagination } from '@/lib/pagination';
import { validateTaskInput, validateTaskUpdate } from '@/lib/taskUtils';

import { getDb, type Database } from '../index';
import { goals, milestones, tasks, type Task } from '../schema';

function assertTaskId(taskId: string): void {
  if (!isUuid(taskId)) {
    throw new DomainError('NOT_FOUND', 'Task not found.');
  }
}

function validateIsComplete(value: unknown): boolean {
  if (typeof value !== 'boolean') {
    throw new DomainError('VALIDATION_ERROR', 'Choose whether the task is complete.');
  }

  return value;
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

async function assertMilestoneInGoal(
  db: Database,
  milestoneId: string,
  goalId: string,
): Promise<void> {
  const [milestone] = await db
    .select({ id: milestones.id })
    .from(milestones)
    .where(and(eq(milestones.id, milestoneId), eq(milestones.goalId, goalId)))
    .limit(1);

  if (!milestone) {
    throw new DomainError(
      'INVALID_RELATION',
      'Choose a milestone that belongs to the selected goal.',
    );
  }
}

async function findOwnedTask(db: Database, userId: string, taskId: string): Promise<Task> {
  const [row] = await db
    .select()
    .from(tasks)
    .innerJoin(goals, eq(tasks.goalId, goals.id))
    .where(and(eq(tasks.id, taskId), eq(goals.userId, userId)))
    .limit(1);

  if (!row) {
    throw new DomainError('NOT_FOUND', 'Task not found.');
  }

  return row.tasks;
}

function ownedTaskGoalSubquery(db: Database, userId: string) {
  return db
    .select({ id: goals.id })
    .from(goals)
    .where(and(eq(goals.id, tasks.goalId), eq(goals.userId, userId)));
}

function validateTaskQuery(query?: TaskQuery): void {
  if (!query) {
    return;
  }

  if (query.goalId !== undefined && !isUuid(query.goalId)) {
    throw new DomainError('VALIDATION_ERROR', 'Choose a valid goal.');
  }

  if (query.milestoneId !== undefined && !isUuid(query.milestoneId)) {
    throw new DomainError('VALIDATION_ERROR', 'Choose a valid milestone.');
  }

  if (query.isComplete !== undefined && typeof query.isComplete !== 'boolean') {
    throw new DomainError('VALIDATION_ERROR', 'Choose whether the task is complete.');
  }
}

function getTaskFilter(userId: string, query?: TaskQuery) {
  const filters = [eq(goals.userId, userId)];

  if (query?.goalId) {
    filters.push(eq(tasks.goalId, query.goalId));
  }

  if (query?.milestoneId) {
    filters.push(eq(tasks.milestoneId, query.milestoneId));
  }

  if (typeof query?.isComplete === 'boolean') {
    filters.push(eq(tasks.isComplete, query.isComplete));
  }

  return and(...filters);
}

export function createTaskModule(db: Database): TaskModule {
  return {
    async createTask(userId, input): Promise<Task> {
      const validation = validateTaskInput(input);

      if (!validation.success) {
        throw new DomainError(
          'VALIDATION_ERROR',
          'Check the highlighted fields.',
          validation.errors,
        );
      }

      const data = validation.data;
      await assertOwnedGoal(db, userId, data.goalId);

      if (data.milestoneId) {
        await assertMilestoneInGoal(db, data.milestoneId, data.goalId);
      }

      const [created] = await db
        .insert(tasks)
        .values({
          goalId: data.goalId,
          milestoneId: data.milestoneId,
          title: data.title,
          description: data.description,
          priority: data.priority,
          dueDate: data.dueDate,
        })
        .returning();

      if (!created) {
        throw new DomainError('DATABASE_ERROR', 'Could not create task.');
      }

      return created;
    },

    async listTasks(userId, query): Promise<Page<Task>> {
      validateTaskQuery(query);
      const pagination = parsePagination(query);
      const where = getTaskFilter(userId, query);
      const [rows, totalRows] = await Promise.all([
        db
          .select()
          .from(tasks)
          .innerJoin(goals, eq(tasks.goalId, goals.id))
          .where(where)
          .orderBy(desc(tasks.createdAt), asc(tasks.id))
          .limit(pagination.limit)
          .offset(pagination.offset),
        db
          .select({ value: count() })
          .from(tasks)
          .innerJoin(goals, eq(tasks.goalId, goals.id))
          .where(where),
      ]);

      return {
        items: rows.map((row) => row.tasks),
        total: Number(totalRows[0]?.value ?? 0),
        ...pagination,
      };
    },

    async updateTask(userId, taskId, input): Promise<Task> {
      assertTaskId(taskId);
      const validation = validateTaskUpdate(input);

      if (!validation.success) {
        throw new DomainError(
          'VALIDATION_ERROR',
          'Check the highlighted fields.',
          validation.errors,
        );
      }

      const existing = await findOwnedTask(db, userId, taskId);
      const data = validation.data;
      const targetGoalId = data.goalId ?? existing.goalId;

      if (targetGoalId !== existing.goalId) {
        await assertOwnedGoal(db, userId, targetGoalId);
      }

      const targetMilestoneId =
        data.milestoneId !== undefined ? data.milestoneId : existing.milestoneId;

      if (targetMilestoneId !== null) {
        await assertMilestoneInGoal(db, targetMilestoneId, targetGoalId);
      }

      const [updated] = await db
        .update(tasks)
        .set(data)
        .where(and(eq(tasks.id, taskId), inArray(tasks.goalId, ownedTaskGoalSubquery(db, userId))))
        .returning();

      if (!updated) {
        throw new DomainError('NOT_FOUND', 'Task not found.');
      }

      return updated;
    },

    async toggleTaskComplete(userId, taskId, isComplete): Promise<Task> {
      assertTaskId(taskId);
      const nextValue = validateIsComplete(isComplete);

      await findOwnedTask(db, userId, taskId);

      const [updated] = await db
        .update(tasks)
        .set({ isComplete: nextValue })
        .where(and(eq(tasks.id, taskId), inArray(tasks.goalId, ownedTaskGoalSubquery(db, userId))))
        .returning();

      if (!updated) {
        throw new DomainError('NOT_FOUND', 'Task not found.');
      }

      return updated;
    },
  };
}

function getDefaultTaskModule() {
  return createTaskModule(getDb());
}

export const taskModule: TaskModule = {
  createTask: (userId, input) => getDefaultTaskModule().createTask(userId, input),
  listTasks: (userId, query) => getDefaultTaskModule().listTasks(userId, query),
  updateTask: (userId, taskId, input) => getDefaultTaskModule().updateTask(userId, taskId, input),
  toggleTaskComplete: (userId, taskId, isComplete) =>
    getDefaultTaskModule().toggleTaskComplete(userId, taskId, isComplete),
};
