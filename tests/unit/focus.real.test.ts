// Opt-in real-database test. Run locally only:
// FLOWSTATE_REAL_DB=1 npx vitest run tests/unit/focus.real.test.ts
import fs from 'node:fs';
import path from 'node:path';

import { and, count, eq, inArray, isNull } from 'drizzle-orm';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { isDomainError } from '@/lib/domain';
import { createDb, type Database } from '@/server/db';
import { createFocusModule } from '@/server/db/adapters/focus';
import { createGoalModule } from '@/server/db/adapters/goals';
import { createTaskModule } from '@/server/db/adapters/tasks';
import { focusSessions, tasks as taskRows, users } from '@/server/db/schema';

const USER_ID = 'focus-real-user';
const USER_EMAIL = 'focus-real@flowstate.test';
const USER_NAME = 'Focus Real User';
const OTHER_USER_ID = 'focus-real-other-user';
const OTHER_USER_EMAIL = 'focus-real-other@flowstate.test';
const OTHER_USER_NAME = 'Focus Real Other';
const CONCURRENT_STARTS = 8;
const UNKNOWN_UUID = '99999999-9999-4999-8999-999999999999';

function readEnvFile(name: string): string | undefined {
  const file = path.resolve(process.cwd(), '.env.local');

  if (!fs.existsSync(file)) return undefined;

  const line = fs
    .readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .find((entry) => entry.startsWith(`${name}=`));

  if (!line) return undefined;

  return line
    .slice(name.length + 1)
    .trim()
    .replace(/^['"]|['"]$/g, '');
}

function resolveDatabaseUrl(): string | undefined {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.FLOWSTATE_REAL_DB !== '1') return undefined;

  return readEnvFile('DATABASE_URL');
}

function isLocalDatabase(connectionString: string): boolean {
  try {
    const url = new URL(connectionString);

    return (
      (url.hostname === '127.0.0.1' ||
        url.hostname === 'localhost' ||
        url.hostname === '::1' ||
        url.hostname === '[::1]') &&
      url.port === '5432'
    );
  } catch {
    return false;
  }
}

function hasErrorCode(error: unknown, expected: string): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  if ('code' in error && error.code === expected) {
    return true;
  }

  if ('cause' in error) {
    return hasErrorCode(error.cause, expected);
  }

  return false;
}

const RUN_REAL_DB = process.env.FLOWSTATE_REAL_DB === '1';
const connectionString = RUN_REAL_DB ? resolveDatabaseUrl() : undefined;

if (RUN_REAL_DB && (!connectionString || !isLocalDatabase(connectionString))) {
  throw new Error(
    'FLOWSTATE_REAL_DB=1 requires a local PostgreSQL DATABASE_URL (127.0.0.1, localhost, or ::1 on port 5432). Refusing to run against a remote database.',
  );
}

describe.skipIf(!RUN_REAL_DB)('focus sessions against a real local database', () => {
  let db: Database;
  let focus: ReturnType<typeof createFocusModule>;
  let goals: ReturnType<typeof createGoalModule>;
  let taskModule: ReturnType<typeof createTaskModule>;
  let userTaskId = '';
  let otherTaskId = '';

  beforeAll(async () => {
    if (!connectionString) {
      throw new Error('FLOWSTATE_REAL_DB=1 requires DATABASE_URL.');
    }

    process.env.DATABASE_URL = connectionString;
    db = createDb(connectionString);
    focus = createFocusModule(db);
    goals = createGoalModule(db);
    taskModule = createTaskModule(db);

    await db.delete(users).where(inArray(users.id, [USER_ID, OTHER_USER_ID]));
    await db.insert(users).values([
      { id: USER_ID, email: USER_EMAIL, name: USER_NAME },
      { id: OTHER_USER_ID, email: OTHER_USER_EMAIL, name: OTHER_USER_NAME },
    ]);

    const userGoal = await goals.createGoal(USER_ID, { title: 'Real focus goal' });
    const otherGoal = await goals.createGoal(OTHER_USER_ID, { title: 'Other focus goal' });
    const userTask = await taskModule.createTask(USER_ID, {
      goalId: userGoal.id,
      title: 'Real focus task',
    });
    const otherTask = await taskModule.createTask(OTHER_USER_ID, {
      goalId: otherGoal.id,
      title: 'Other focus task',
    });

    userTaskId = userTask.id;
    otherTaskId = otherTask.id;
  });

  beforeEach(async () => {
    await db.delete(focusSessions).where(inArray(focusSessions.userId, [USER_ID, OTHER_USER_ID]));
  });

  afterAll(async () => {
    if (db) {
      await db.delete(users).where(inArray(users.id, [USER_ID, OTHER_USER_ID]));
    }
  });

  it('allows one running session per user under concurrent starts and enforces the partial unique index', async () => {
    const results = await Promise.allSettled(
      Array.from({ length: CONCURRENT_STARTS }, () =>
        focus.startFocusSession(USER_ID, { taskId: userTaskId }),
      ),
    );
    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(CONCURRENT_STARTS - 1);

    for (const result of rejected) {
      expect(isDomainError(result.reason)).toBe(true);
      if (isDomainError(result.reason)) {
        expect(result.reason.code).toBe('CONFLICT');
      }
    }

    const active = await focus.getActiveFocusSession(USER_ID);
    expect(active).not.toBeNull();
    expect(active?.id).toBe(fulfilled[0].value.id);

    const runningRows = await db
      .select({ value: count() })
      .from(focusSessions)
      .where(and(eq(focusSessions.userId, USER_ID), isNull(focusSessions.endedAt)));

    expect(Number(runningRows[0]?.value ?? 0)).toBe(1);

    const uniqueIndexError = await db
      .insert(focusSessions)
      .values({ userId: USER_ID, taskId: userTaskId })
      .catch((error: unknown) => error);

    expect(uniqueIndexError).toBeInstanceOf(Error);
    expect(hasErrorCode(uniqueIndexError, '23505')).toBe(true);
  });

  it('rejects cross-user task and session access with NOT_FOUND', async () => {
    const session = await focus.startFocusSession(USER_ID, { taskId: userTaskId });

    await expect(
      focus.startFocusSession(OTHER_USER_ID, { taskId: userTaskId }),
    ).rejects.toMatchObject({ name: 'DomainError', code: 'NOT_FOUND' });
    await expect(focus.stopFocusSession(OTHER_USER_ID, session.id)).rejects.toMatchObject({
      name: 'DomainError',
      code: 'NOT_FOUND',
    });
    await expect(focus.startFocusSession(USER_ID, { taskId: UNKNOWN_UUID })).rejects.toMatchObject({
      name: 'DomainError',
      code: 'NOT_FOUND',
    });
    await expect(focus.startFocusSession(USER_ID, { taskId: 'not-a-uuid' })).rejects.toMatchObject({
      name: 'DomainError',
      code: 'VALIDATION_ERROR',
    });

    const otherList = await focus.listFocusSessions(OTHER_USER_ID);
    expect(otherList.items).toHaveLength(0);
    expect(otherList.total).toBe(0);

    const active = await focus.getActiveFocusSession(USER_ID);
    expect(active?.id).toBe(session.id);

    const otherActive = await focus.getActiveFocusSession(OTHER_USER_ID);
    expect(otherActive).toBeNull();

    const otherSession = await focus.startFocusSession(OTHER_USER_ID, {
      taskId: otherTaskId,
    });
    expect(otherSession.userId).toBe(OTHER_USER_ID);
    expect(otherSession.taskId).toBe(otherTaskId);
  });

  it('stops a session once, keeps endedAt after startedAt, and rejects a second stop', async () => {
    const session = await focus.startFocusSession(USER_ID, { taskId: userTaskId });

    expect(session.endedAt).toBeNull();

    const stopped = await focus.stopFocusSession(USER_ID, session.id);

    expect(stopped.id).toBe(session.id);
    expect(stopped.endedAt).not.toBeNull();
    if (stopped.endedAt) {
      expect(stopped.endedAt.getTime()).toBeGreaterThan(stopped.startedAt.getTime());
    }
    expect(await focus.getActiveFocusSession(USER_ID)).toBeNull();

    await expect(focus.stopFocusSession(USER_ID, session.id)).rejects.toMatchObject({
      name: 'DomainError',
      code: 'CONFLICT',
      message: 'This focus session has already ended.',
    });

    const listed = await focus.listFocusSessions(USER_ID);
    expect(listed.items).toHaveLength(1);
    expect(listed.items[0].endedAt?.getTime()).toBe(stopped.endedAt?.getTime());
  });

  it('filters by task, orders deterministically, and paginates with shared limits', async () => {
    const first = new Date('2026-12-30T08:00:00.000Z');
    const second = new Date('2026-12-30T09:00:00.000Z');
    const third = new Date('2026-12-30T10:00:00.000Z');
    const end = new Date('2026-12-30T11:00:00.000Z');

    await db.insert(focusSessions).values([
      {
        userId: USER_ID,
        taskId: userTaskId,
        startedAt: first,
        endedAt: end,
      },
      {
        userId: USER_ID,
        taskId: otherTaskId,
        startedAt: second,
        endedAt: end,
      },
      {
        userId: USER_ID,
        taskId: userTaskId,
        startedAt: third,
        endedAt: end,
      },
    ]);

    const firstPage = await focus.listFocusSessions(USER_ID, { limit: 2, offset: 0 });
    expect(firstPage.total).toBe(3);
    expect(firstPage.limit).toBe(2);
    expect(firstPage.offset).toBe(0);
    expect(firstPage.items.map((item) => item.startedAt.getTime())).toEqual([
      third.getTime(),
      second.getTime(),
    ]);

    const secondPage = await focus.listFocusSessions(USER_ID, { limit: 2, offset: 2 });
    expect(secondPage.total).toBe(3);
    expect(secondPage.items.map((item) => item.startedAt.getTime())).toEqual([first.getTime()]);

    const filtered = await focus.listFocusSessions(USER_ID, { taskId: userTaskId });
    expect(filtered.total).toBe(2);
    expect(filtered.items.every((item) => item.taskId === userTaskId)).toBe(true);
    expect(filtered.items.map((item) => item.startedAt.getTime())).toEqual([
      third.getTime(),
      first.getTime(),
    ]);

    const otherFiltered = await focus.listFocusSessions(USER_ID, {
      taskId: otherTaskId,
    });
    expect(otherFiltered.total).toBe(1);
    expect(otherFiltered.items[0]?.taskId).toBe(otherTaskId);

    const clamped = await focus.listFocusSessions(USER_ID, { limit: 500, offset: -10 });
    expect(clamped.limit).toBe(100);
    expect(clamped.offset).toBe(0);

    await expect(focus.listFocusSessions(USER_ID, { taskId: 'not-a-uuid' })).rejects.toMatchObject({
      name: 'DomainError',
      code: 'VALIDATION_ERROR',
    });
  });

  it('returns an empty page and no active session for a fresh user', async () => {
    const empty = await focus.listFocusSessions(OTHER_USER_ID);
    const active = await focus.getActiveFocusSession(OTHER_USER_ID);

    expect(empty).toEqual({ items: [], total: 0, limit: 20, offset: 0 });
    expect(active).toBeNull();
  });

  it('removes sessions when their task is deleted', async () => {
    const temporaryGoal = await goals.createGoal(USER_ID, { title: 'Cascade goal' });
    const temporaryTask = await taskModule.createTask(USER_ID, {
      goalId: temporaryGoal.id,
      title: 'Cascade task',
    });
    const session = await focus.startFocusSession(USER_ID, { taskId: temporaryTask.id });

    await db.delete(taskRows).where(eq(taskRows.id, temporaryTask.id));

    const remaining = await db.select().from(focusSessions).where(eq(focusSessions.id, session.id));
    expect(remaining).toHaveLength(0);
  });
});
