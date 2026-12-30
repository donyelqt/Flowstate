import { and, asc, count, desc, eq, isNull, lt } from 'drizzle-orm';

import {
  DomainError,
  isUuid,
  type FocusModule,
  type FocusSessionQuery,
  type Page,
} from '@/lib/domain';
import { validateStartFocusSessionInput } from '@/lib/focusUtils';
import { parsePagination } from '@/lib/pagination';

import { getDb, type Database } from '../index';
import { focusSessions, goals, tasks, type FocusSession } from '../schema';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function getDatabaseErrorCode(error: unknown): string | undefined {
  if (!isRecord(error)) {
    return undefined;
  }

  if (typeof error.code === 'string') {
    return error.code;
  }

  if (isRecord(error.cause) && typeof error.cause.code === 'string') {
    return error.cause.code;
  }

  return undefined;
}

function assertSessionId(sessionId: string): void {
  if (!isUuid(sessionId)) {
    throw new DomainError('NOT_FOUND', 'Focus session not found.');
  }
}

function validateFocusSessionQuery(query?: FocusSessionQuery): void {
  if (query?.taskId !== undefined && !isUuid(query.taskId)) {
    throw new DomainError('VALIDATION_ERROR', 'Choose a valid task.');
  }
}

function getFocusSessionFilter(userId: string, query?: FocusSessionQuery) {
  const filters = [eq(focusSessions.userId, userId)];

  if (query?.taskId) {
    filters.push(eq(focusSessions.taskId, query.taskId));
  }

  return and(...filters);
}

export function createFocusModule(db: Database): FocusModule {
  return {
    async startFocusSession(userId, input): Promise<FocusSession> {
      const validation = validateStartFocusSessionInput(input);

      if (!validation.success) {
        throw new DomainError(
          'VALIDATION_ERROR',
          'Check the highlighted fields.',
          validation.errors,
        );
      }

      const { taskId } = validation.data;
      const [ownedTask] = await db
        .select({ id: tasks.id })
        .from(tasks)
        .innerJoin(goals, eq(tasks.goalId, goals.id))
        .where(and(eq(tasks.id, taskId), eq(goals.userId, userId)))
        .limit(1);

      if (!ownedTask) {
        throw new DomainError('NOT_FOUND', 'Task not found.');
      }

      try {
        const [created] = await db
          .insert(focusSessions)
          .values({
            userId,
            taskId,
            startedAt: new Date(),
          })
          .returning();

        if (!created) {
          throw new DomainError('DATABASE_ERROR', 'Could not start focus session.');
        }

        return created;
      } catch (error) {
        const code = getDatabaseErrorCode(error);

        if (code === '23505') {
          throw new DomainError(
            'CONFLICT',
            'A focus session is already running. Stop it before starting another.',
          );
        }

        if (code === '23503') {
          throw new DomainError('NOT_FOUND', 'Task not found.');
        }

        throw error;
      }
    },

    async stopFocusSession(userId, sessionId): Promise<FocusSession> {
      assertSessionId(sessionId);

      const [existing] = await db
        .select()
        .from(focusSessions)
        .where(and(eq(focusSessions.id, sessionId), eq(focusSessions.userId, userId)))
        .limit(1);

      if (!existing) {
        throw new DomainError('NOT_FOUND', 'Focus session not found.');
      }

      if (existing.endedAt !== null) {
        throw new DomainError('CONFLICT', 'This focus session has already ended.');
      }

      const endedAt = new Date(Math.max(Date.now(), existing.startedAt.getTime() + 1));
      const [updated] = await db
        .update(focusSessions)
        .set({ endedAt })
        .where(
          and(
            eq(focusSessions.id, sessionId),
            eq(focusSessions.userId, userId),
            isNull(focusSessions.endedAt),
            lt(focusSessions.startedAt, endedAt),
          ),
        )
        .returning();

      if (!updated) {
        throw new DomainError('CONFLICT', 'This focus session has already ended.');
      }

      return updated;
    },

    async getActiveFocusSession(userId): Promise<FocusSession | null> {
      const [active] = await db
        .select()
        .from(focusSessions)
        .where(and(eq(focusSessions.userId, userId), isNull(focusSessions.endedAt)))
        .limit(1);

      return active ?? null;
    },

    async listFocusSessions(userId, query): Promise<Page<FocusSession>> {
      validateFocusSessionQuery(query);
      const pagination = parsePagination(query);
      const where = getFocusSessionFilter(userId, query);
      const [rows, totalRows] = await Promise.all([
        db
          .select()
          .from(focusSessions)
          .where(where)
          .orderBy(desc(focusSessions.startedAt), asc(focusSessions.id))
          .limit(pagination.limit)
          .offset(pagination.offset),
        db.select({ value: count() }).from(focusSessions).where(where),
      ]);

      return {
        items: rows,
        total: Number(totalRows[0]?.value ?? 0),
        ...pagination,
      };
    },
  };
}

function getDefaultFocusModule() {
  return createFocusModule(getDb());
}

export const focusModule: FocusModule = {
  startFocusSession: (userId, input) => getDefaultFocusModule().startFocusSession(userId, input),
  stopFocusSession: (userId, sessionId) =>
    getDefaultFocusModule().stopFocusSession(userId, sessionId),
  getActiveFocusSession: (userId) => getDefaultFocusModule().getActiveFocusSession(userId),
  listFocusSessions: (userId, query) => getDefaultFocusModule().listFocusSessions(userId, query),
};
