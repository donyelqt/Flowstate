// Opt-in real-database stress test. Run locally only:
// FLOWSTATE_REAL_DB=1 npx vitest run tests/unit/milestones.lock.real.test.ts
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

import { eq, inArray } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DomainError } from '@/lib/domain';
import { createDb, type Database } from '@/server/db';
import { createGoalModule } from '@/server/db/adapters/goals';
import { createMilestoneModule } from '@/server/db/adapters/milestones';
import { createTaskModule } from '@/server/db/adapters/tasks';
import { milestones as milestoneRows, tasks as taskRows, users } from '@/server/db/schema';

const REPEATS = 3;
const SINGLE_CONCURRENCY = 50;
const MIXED_LEFT = 30;
const MIXED_RIGHT = 20;
const MULTI_GOALS = 20;
const MULTI_PER_GOAL = 10;

const USER_ID = 'milestone-stress-user';
const USER_EMAIL = 'milestone-stress@flowstate.test';
const USER_NAME = 'Milestone Stress User';
const OTHER_USER_ID = 'milestone-stress-other-user';
const OTHER_USER_EMAIL = 'milestone-stress-other@flowstate.test';
const OTHER_USER_NAME = 'Milestone Stress Other User';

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

function describeDatabase(connectionString: string): string {
  const url = new URL(connectionString);

  return `${url.hostname}${url.port ? `:${url.port}` : ''}${url.pathname}`;
}

const RUN_REAL_DB = process.env.FLOWSTATE_REAL_DB === '1';
const connectionString = RUN_REAL_DB ? resolveDatabaseUrl() : undefined;

if (RUN_REAL_DB && (!connectionString || !isLocalDatabase(connectionString))) {
  throw new Error(
    'FLOWSTATE_REAL_DB=1 requires a local PostgreSQL DATABASE_URL (127.0.0.1, localhost, or ::1 on port 5432). Refusing to run against a remote database.',
  );
}

interface TimedResult<T> {
  value: T;
  ms: number;
}

interface ConcurrentResult<T> {
  rows: TimedResult<T>[];
  elapsedMs: number;
}

interface LatencyStats {
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
}

async function timed<T>(work: () => Promise<T>): Promise<TimedResult<T>> {
  const started = performance.now();
  const value = await work();

  return { value, ms: performance.now() - started };
}

async function runConcurrent<T>(
  count: number,
  work: (index: number) => Promise<T>,
): Promise<ConcurrentResult<T>> {
  const started = performance.now();
  const rows = await Promise.all(
    Array.from({ length: count }, (_, index) => timed(() => work(index))),
  );

  return { rows, elapsedMs: performance.now() - started };
}

function percentile(sorted: number[], percentileValue: number): number {
  if (sorted.length === 0) return 0;

  const index = Math.min(
    sorted.length - 1,
    Math.floor((percentileValue / 100) * (sorted.length - 1)),
  );

  return sorted[index];
}

function latencyStats(rows: Array<{ ms: number }>): LatencyStats {
  const sorted = rows.map((row) => row.ms).sort((a, b) => a - b);

  return {
    p50Ms: Math.round(percentile(sorted, 50)),
    p95Ms: Math.round(percentile(sorted, 95)),
    maxMs: Math.round(sorted[sorted.length - 1] ?? 0),
  };
}

function logRun(
  scenario: string,
  repeat: number,
  elapsedMs: number,
  rows: Array<{ ms: number }>,
  fingerprint: string,
): void {
  console.log(
    `STRESS ${scenario} repeat=${repeat}/${REPEATS} elapsedMs=${Math.round(elapsedMs)} ${JSON.stringify(latencyStats(rows))} fingerprint=${fingerprint}`,
  );
}

describe.skipIf(!RUN_REAL_DB)('milestone order lock against a real local database', () => {
  let db: Database;
  let goals: ReturnType<typeof createGoalModule>;
  let milestones: ReturnType<typeof createMilestoneModule>;
  let tasks: ReturnType<typeof createTaskModule>;

  beforeAll(async () => {
    if (!connectionString) {
      throw new Error('FLOWSTATE_REAL_DB=1 requires DATABASE_URL.');
    }

    process.env.DATABASE_URL = connectionString;
    db = createDb(connectionString);
    goals = createGoalModule(db);
    milestones = createMilestoneModule(db);
    tasks = createTaskModule(db);

    await db.delete(users).where(inArray(users.id, [USER_ID, OTHER_USER_ID]));
    await db.insert(users).values([
      { id: USER_ID, email: USER_EMAIL, name: USER_NAME },
      { id: OTHER_USER_ID, email: OTHER_USER_EMAIL, name: OTHER_USER_NAME },
    ]);

    console.log(
      `STRESS database=${describeDatabase(connectionString)} repeats=${REPEATS} single=${SINGLE_CONCURRENCY} mixed=${MIXED_LEFT}+${MIXED_RIGHT} multi=${MULTI_GOALS}x${MULTI_PER_GOAL}`,
    );
  });

  afterAll(async () => {
    if (db) {
      await db.delete(users).where(inArray(users.id, [USER_ID, OTHER_USER_ID]));
    }
  });

  it(
    `${SINGLE_CONCURRENCY} concurrent adds on one goal produce orders 0-${SINGLE_CONCURRENCY - 1}`,
    { timeout: 60_000 },
    async () => {
      const expected = Array.from({ length: SINGLE_CONCURRENCY }, (_, index) => index);

      for (let repeat = 1; repeat <= REPEATS; repeat += 1) {
        const goal = await goals.createGoal(USER_ID, { title: `stress-single-${repeat}` });

        try {
          const { rows, elapsedMs } = await runConcurrent(SINGLE_CONCURRENCY, (index) =>
            milestones.addMilestone(USER_ID, goal.id, { title: `m-${index}` }),
          );
          const orders = rows.map((row) => row.value.order).sort((a, b) => a - b);

          expect(orders).toEqual(expected);
          logRun('single-goal-50', repeat, elapsedMs, rows, `orders=0-${SINGLE_CONCURRENCY - 1}`);
        } finally {
          await goals.deleteGoal(USER_ID, goal.id);
        }
      }
    },
  );

  it(
    `concurrent adds on two goals stay contiguous per goal (${MIXED_LEFT}+${MIXED_RIGHT})`,
    { timeout: 60_000 },
    async () => {
      const leftExpected = Array.from({ length: MIXED_LEFT }, (_, index) => index);
      const rightExpected = Array.from({ length: MIXED_RIGHT }, (_, index) => index);

      for (let repeat = 1; repeat <= REPEATS; repeat += 1) {
        const left = await goals.createGoal(USER_ID, { title: `stress-mixed-left-${repeat}` });
        const right = await goals.createGoal(USER_ID, { title: `stress-mixed-right-${repeat}` });

        try {
          const started = performance.now();
          const [leftResult, rightResult] = await Promise.all([
            runConcurrent(MIXED_LEFT, (index) =>
              milestones.addMilestone(USER_ID, left.id, { title: `left-${index}` }),
            ),
            runConcurrent(MIXED_RIGHT, (index) =>
              milestones.addMilestone(USER_ID, right.id, { title: `right-${index}` }),
            ),
          ]);
          const elapsedMs = performance.now() - started;
          const leftOrders = leftResult.rows.map((row) => row.value.order).sort((a, b) => a - b);
          const rightOrders = rightResult.rows.map((row) => row.value.order).sort((a, b) => a - b);

          expect(leftOrders).toEqual(leftExpected);
          expect(rightOrders).toEqual(rightExpected);

          logRun(
            'mixed-goals-50',
            repeat,
            elapsedMs,
            [...leftResult.rows, ...rightResult.rows],
            `left=0-${MIXED_LEFT - 1} right=0-${MIXED_RIGHT - 1}`,
          );
        } finally {
          await Promise.all([
            goals.deleteGoal(USER_ID, left.id),
            goals.deleteGoal(USER_ID, right.id),
          ]);
        }
      }
    },
  );

  it(
    `${MULTI_GOALS} goals with ${MULTI_PER_GOAL} concurrent adds each stay contiguous`,
    { timeout: 60_000 },
    async () => {
      const expected = Array.from({ length: MULTI_PER_GOAL }, (_, index) => index);

      for (let repeat = 1; repeat <= REPEATS; repeat += 1) {
        const created = await Promise.all(
          Array.from({ length: MULTI_GOALS }, (_, index) =>
            goals.createGoal(USER_ID, { title: `stress-multi-${repeat}-${index}` }),
          ),
        );

        try {
          const started = performance.now();
          const batches = await Promise.all(
            created.map((goal) =>
              runConcurrent(MULTI_PER_GOAL, (index) =>
                milestones.addMilestone(USER_ID, goal.id, { title: `m-${index}` }),
              ),
            ),
          );
          const elapsedMs = performance.now() - started;
          const rows: Array<{ ms: number }> = [];

          batches.forEach((batch) => {
            const orders = batch.rows.map((row) => row.value.order).sort((a, b) => a - b);

            expect(orders).toEqual(expected);
            rows.push(...batch.rows);
          });

          logRun(
            'multi-goal-200',
            repeat,
            elapsedMs,
            rows,
            `goals=${MULTI_GOALS} each=0-${MULTI_PER_GOAL - 1}`,
          );
        } finally {
          await Promise.all(created.map((goal) => goals.deleteGoal(USER_ID, goal.id)));
        }
      }
    },
  );

  it('uses max + 1 after a deletion leaves a gap', { timeout: 60_000 }, async () => {
    for (let repeat = 1; repeat <= REPEATS; repeat += 1) {
      const goal = await goals.createGoal(USER_ID, { title: `stress-gap-${repeat}` });

      try {
        const started = performance.now();
        const one = await milestones.addMilestone(USER_ID, goal.id, { title: 'One' });
        const two = await milestones.addMilestone(USER_ID, goal.id, { title: 'Two' });
        const three = await milestones.addMilestone(USER_ID, goal.id, { title: 'Three' });

        await db.delete(milestoneRows).where(eq(milestoneRows.id, two.id));

        const next = await milestones.addMilestone(USER_ID, goal.id, { title: 'Four' });
        const list = await milestones.listMilestones(USER_ID, goal.id);
        const kept = list.items.map((milestone) => milestone.order).sort((a, b) => a - b);

        expect(next.order).toBe(3);
        expect(kept).toEqual([0, 2, 3]);
        expect(new Set(kept).size).toBe(kept.length);
        expect(one.order).toBe(0);
        expect(three.order).toBe(2);

        console.log(
          `STRESS gap-max-plus-one repeat=${repeat}/${REPEATS} elapsedMs=${Math.round(performance.now() - started)} fingerprint=kept=${kept.join(',')};next=${next.order}`,
        );
      } finally {
        await goals.deleteGoal(USER_ID, goal.id);
      }
    }
  });

  it('keeps the unique goal/order index as a backstop', { timeout: 60_000 }, async () => {
    const goal = await goals.createGoal(USER_ID, { title: 'stress-backstop' });

    try {
      await db.insert(milestoneRows).values({ goalId: goal.id, title: 'first', order: 0 });

      const error = await db
        .insert(milestoneRows)
        .values({ goalId: goal.id, title: 'second', order: 0 })
        .catch((value: unknown) => value);

      expect(error).toBeInstanceOf(Error);
      expect((error as { cause?: { code?: string } }).cause?.code).toBe('23505');
    } finally {
      await goals.deleteGoal(USER_ID, goal.id);
    }
  });

  it('rejects a non-owner adding a milestone', async () => {
    const goal = await goals.createGoal(USER_ID, { title: 'stress-auth' });

    try {
      const error = await milestones
        .addMilestone(OTHER_USER_ID, goal.id, { title: 'intruder' })
        .catch((value: unknown) => value);

      expect(error).toBeInstanceOf(DomainError);
      expect((error as DomainError).code).toBe('NOT_FOUND');

      const rows = await db.select().from(milestoneRows).where(eq(milestoneRows.goalId, goal.id));
      expect(rows).toHaveLength(0);
    } finally {
      await goals.deleteGoal(USER_ID, goal.id);
    }
  });

  it(
    'creates 50 concurrent tasks under one goal and keeps them owned',
    { timeout: 60_000 },
    async () => {
      const goal = await goals.createGoal(USER_ID, { title: 'stress-tasks-create' });

      try {
        const { rows } = await runConcurrent(50, (index) =>
          tasks.createTask(USER_ID, {
            goalId: goal.id,
            milestoneId: null,
            title: `task-${index}`,
            description: null,
            priority: 'medium',
            dueDate: null,
          }),
        );

        expect(new Set(rows.map((row) => row.value.id)).size).toBe(50);
        expect(rows.every((row) => row.value.goalId === goal.id)).toBe(true);

        const list = await tasks.listTasks(USER_ID, { goalId: goal.id, limit: 100 });
        expect(list.total).toBe(50);
        expect(list.items).toHaveLength(50);
        expect(new Set(list.items.map((item) => item.id)).size).toBe(50);
      } finally {
        await goals.deleteGoal(USER_ID, goal.id);
      }
    },
  );

  it('rejects a non-owner creating a task', async () => {
    const goal = await goals.createGoal(USER_ID, { title: 'stress-auth-task' });

    try {
      const error = await tasks
        .createTask(OTHER_USER_ID, {
          goalId: goal.id,
          milestoneId: null,
          title: 'intruder',
          description: null,
          priority: 'medium',
          dueDate: null,
        })
        .catch((value: unknown) => value);

      expect(error).toBeInstanceOf(DomainError);
      expect((error as DomainError).code).toBe('NOT_FOUND');

      const rows = await db.select().from(taskRows).where(eq(taskRows.goalId, goal.id));
      expect(rows).toHaveLength(0);
    } finally {
      await goals.deleteGoal(USER_ID, goal.id);
    }
  });

  it('toggles 50 tasks concurrently and persists completion', { timeout: 60_000 }, async () => {
    const goal = await goals.createGoal(USER_ID, { title: 'stress-tasks-toggle' });

    try {
      const created = await Promise.all(
        Array.from({ length: 50 }, (_, index) =>
          tasks.createTask(USER_ID, {
            goalId: goal.id,
            milestoneId: null,
            title: `toggle-${index}`,
            description: null,
            priority: 'medium',
            dueDate: null,
          }),
        ),
      );

      const updated = await runConcurrent(50, (index) =>
        tasks.toggleTaskComplete(USER_ID, created[index].id, true),
      );

      expect(updated.rows.every((row) => row.value.isComplete)).toBe(true);

      const list = await tasks.listTasks(USER_ID, { goalId: goal.id, limit: 100 });
      expect(list.total).toBe(50);
      expect(list.items.every((item) => item.isComplete)).toBe(true);
    } finally {
      await goals.deleteGoal(USER_ID, goal.id);
    }
  });
});
