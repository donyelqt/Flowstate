import { describe, expect, it, vi } from 'vitest';

import { DomainError } from '@/lib/domain';
import { createAnalyticsModule } from '@/server/db/adapters/analytics';
import { createDailyPlanModule, dailyPlanModule } from '@/server/db/adapters/dailyPlan';
import { createGoalModule, goalModule } from '@/server/db/adapters/goals';
import { createMilestoneModule, milestoneModule } from '@/server/db/adapters/milestones';
import { createTaskModule, taskModule } from '@/server/db/adapters/tasks';
import type { Database } from '@/server/db';
import { type Goal, type Milestone, type Task } from '@/server/db/schema';

const USER_ID = 'user-1';
const GOAL_ID = '11111111-1111-4111-8111-111111111111';
const GOAL_ID_2 = '22222222-2222-4222-8222-222222222222';
const MILESTONE_ID = '33333333-3333-4333-8333-333333333333';
const MILESTONE_ID_2 = '44444444-4444-4444-8444-444444444444';
const TASK_ID = '55555555-5555-4555-8555-555555555555';

type Chain = PromiseLike<unknown> & {
  from: (...args: unknown[]) => Chain;
  innerJoin: (...args: unknown[]) => Chain;
  where: (...args: unknown[]) => Chain;
  orderBy: (...args: unknown[]) => Chain;
  groupBy: (...args: unknown[]) => Chain;
  for: (mode: string) => Chain;
  limit: (...args: unknown[]) => Chain;
  offset: (...args: unknown[]) => Chain;
  values: (...args: unknown[]) => Chain;
  set: (...args: unknown[]) => Chain;
  returning: (...args: unknown[]) => Promise<unknown>;
};

type FakeCalls = {
  forCalls: string[];
  fromCalls: unknown[];
};

type FakeClient = {
  client: Database;
  select: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  execute: ReturnType<typeof vi.fn>;
};

type FakeDb = {
  db: Database;
  tx: Database;
  select: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
  txSelect: ReturnType<typeof vi.fn>;
  txInsert: ReturnType<typeof vi.fn>;
  txUpdate: ReturnType<typeof vi.fn>;
  txDelete: ReturnType<typeof vi.fn>;
  execute: ReturnType<typeof vi.fn>;
  valuesCalls: unknown[];
  setCalls: unknown[];
  forCalls: string[];
  txForCalls: string[];
  dbForCalls: string[];
  txFromCalls: unknown[];
  dbFromCalls: unknown[];
  transaction: ReturnType<typeof vi.fn>;
  didRollback: () => boolean;
};

function createFakeDb(results: unknown[]): FakeDb {
  const queue = [...results];
  const valuesCalls: unknown[] = [];
  const setCalls: unknown[] = [];
  const dbCalls: FakeCalls = { forCalls: [], fromCalls: [] };
  const txCalls: FakeCalls = { forCalls: [], fromCalls: [] };

  const createChain = (result: unknown, calls: FakeCalls): Chain => {
    const promise = Promise.resolve(result);
    const node: Chain = {
      from: (...args: unknown[]) => {
        calls.fromCalls.push(args[0]);
        return node;
      },
      innerJoin: () => node,
      where: () => node,
      orderBy: () => node,
      groupBy: () => node,
      for: (mode: string) => {
        calls.forCalls.push(mode);
        return node;
      },
      limit: () => node,
      offset: () => node,
      values: (values: unknown) => {
        valuesCalls.push(values);
        return node;
      },
      set: (values: unknown) => {
        setCalls.push(values);
        return node;
      },
      returning: () => Promise.resolve(result),
      then: (onFulfilled, onRejected) => promise.then(onFulfilled, onRejected),
    };

    return node;
  };

  const createClient = (calls: FakeCalls): FakeClient => {
    const next = () => createChain(queue.shift(), calls);
    const select = vi.fn(() => next());
    const insert = vi.fn(() => next());
    const update = vi.fn(() => next());
    const remove = vi.fn(() => next());
    const execute = vi.fn(async () => queue.shift());

    return {
      client: { select, insert, update, delete: remove, execute } as unknown as Database,
      select,
      insert,
      update,
      delete: remove,
      execute,
    };
  };

  const dbClient = createClient(dbCalls);
  const txClient = createClient(txCalls);
  let rolledBack = false;

  // Keep db and tx distinct so a query on the wrong client fails the test.
  const transaction = vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => {
    try {
      return await callback(txClient.client);
    } catch (error) {
      rolledBack = true;
      throw error;
    }
  });

  return {
    db: { ...dbClient.client, transaction } as unknown as Database,
    tx: txClient.client,
    select: dbClient.select,
    insert: dbClient.insert,
    update: dbClient.update,
    delete: dbClient.delete,
    txSelect: txClient.select,
    txInsert: txClient.insert,
    txUpdate: txClient.update,
    txDelete: txClient.delete,
    execute: dbClient.execute,
    valuesCalls,
    setCalls,
    forCalls: dbCalls.forCalls,
    txForCalls: txCalls.forCalls,
    dbForCalls: dbCalls.forCalls,
    txFromCalls: txCalls.fromCalls,
    dbFromCalls: dbCalls.fromCalls,
    transaction,
    didRollback: () => rolledBack,
  };
}

function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: GOAL_ID,
    userId: USER_ID,
    title: 'Ship Flowstate',
    description: null,
    deadline: null,
    status: 'active',
    createdAt: new Date('2026-12-01T10:00:00.000Z'),
    ...overrides,
  };
}

function makeMilestone(overrides: Partial<Milestone> = {}): Milestone {
  return {
    id: MILESTONE_ID,
    goalId: GOAL_ID,
    title: 'First milestone',
    order: 0,
    isComplete: false,
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: TASK_ID,
    goalId: GOAL_ID,
    milestoneId: null,
    title: 'Write tests',
    description: null,
    priority: 'medium',
    dueDate: null,
    isComplete: false,
    createdAt: new Date('2026-12-26T10:00:00.000Z'),
    ...overrides,
  };
}

async function expectDomainError(
  promise: Promise<unknown>,
  code: DomainError['code'],
): Promise<DomainError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(DomainError);
    expect((error as DomainError).code).toBe(code);
    return error as DomainError;
  }

  throw new Error(`Expected DomainError with code ${code}`);
}

describe('goal adapter', () => {
  it('exposes default module functions', () => {
    expect(typeof goalModule.createGoal).toBe('function');
    expect(typeof goalModule.getGoal).toBe('function');
    expect(typeof goalModule.listGoals).toBe('function');
    expect(typeof goalModule.updateGoal).toBe('function');
    expect(typeof goalModule.deleteGoal).toBe('function');
  });

  it('validates and creates a goal', async () => {
    const fake = createFakeDb([[makeGoal()]]);
    const goal = await createGoalModule(fake.db).createGoal(USER_ID, {
      title: '  Ship Flowstate ',
      description: '  ',
      deadline: '',
    });

    expect(goal.id).toBe(GOAL_ID);
    expect(fake.insert).toHaveBeenCalledTimes(1);
    expect(fake.valuesCalls[0]).toEqual({
      userId: USER_ID,
      title: 'Ship Flowstate',
      description: null,
      deadline: null,
    });
  });

  it('rejects invalid input before touching the database', async () => {
    const fake = createFakeDb([]);
    const error = await expectDomainError(
      createGoalModule(fake.db).createGoal(USER_ID, { title: '', deadline: 'bad' }),
      'VALIDATION_ERROR',
    );

    expect(error.fieldErrors).toMatchObject({
      title: 'Enter a goal title.',
      deadline: 'Enter a valid deadline.',
    });
    expect(fake.select).not.toHaveBeenCalled();
  });

  it('reports a database error when insert returns no row', async () => {
    const fake = createFakeDb([[]]);
    await expectDomainError(
      createGoalModule(fake.db).createGoal(USER_ID, { title: 'New goal' }),
      'DATABASE_ERROR',
    );
  });

  it('gets an owned goal and rejects malformed or missing ids', async () => {
    const fake = createFakeDb([[makeGoal()]]);
    const adapter = createGoalModule(fake.db);

    expect((await adapter.getGoal(USER_ID, GOAL_ID)).id).toBe(GOAL_ID);
    await expectDomainError(adapter.getGoal(USER_ID, 'not-a-uuid'), 'NOT_FOUND');

    const empty = createGoalModule(createFakeDb([[]]).db);
    await expectDomainError(empty.getGoal(USER_ID, GOAL_ID), 'NOT_FOUND');
  });

  it('lists goals with pagination defaults and clamps', async () => {
    const fake = createFakeDb([[makeGoal()], [{ value: 2 }], [], [{ value: 0 }]]);
    const adapter = createGoalModule(fake.db);

    expect(await adapter.listGoals(USER_ID, { status: 'active' })).toEqual({
      items: [expect.objectContaining({ id: GOAL_ID })],
      total: 2,
      limit: 20,
      offset: 0,
    });
    expect(await adapter.listGoals(USER_ID, { limit: 500, offset: -3 })).toEqual({
      items: [],
      total: 0,
      limit: 100,
      offset: 0,
    });
  });

  it('updates and deletes owned goals', async () => {
    const updated = makeGoal({ title: 'Updated', status: 'completed' });
    const fake = createFakeDb([[updated], [{ id: GOAL_ID }]]);
    const adapter = createGoalModule(fake.db);

    expect(await adapter.updateGoal(USER_ID, GOAL_ID, { title: 'Updated' })).toEqual(updated);
    expect(fake.setCalls[0]).toEqual({ title: 'Updated' });
    await expect(adapter.deleteGoal(USER_ID, GOAL_ID)).resolves.toBeUndefined();
    await expectDomainError(adapter.updateGoal(USER_ID, GOAL_ID, {}), 'VALIDATION_ERROR');
    await expectDomainError(adapter.updateGoal(USER_ID, 'bad', { title: 'x' }), 'NOT_FOUND');
    await expectDomainError(adapter.deleteGoal(USER_ID, 'bad'), 'NOT_FOUND');

    const missing = createGoalModule(createFakeDb([[], []]).db);
    await expectDomainError(missing.updateGoal(USER_ID, GOAL_ID, { title: 'x' }), 'NOT_FOUND');
    await expectDomainError(missing.deleteGoal(USER_ID, GOAL_ID), 'NOT_FOUND');
  });
});

describe('milestone adapter', () => {
  it('exposes default module functions', () => {
    expect(typeof milestoneModule.addMilestone).toBe('function');
    expect(typeof milestoneModule.listMilestones).toBe('function');
    expect(typeof milestoneModule.setMilestoneComplete).toBe('function');
  });

  it('adds a milestone at max + 1 with one owned insert-select', async () => {
    const created = {
      owned_id: GOAL_ID,
      id: MILESTONE_ID,
      goal_id: GOAL_ID,
      title: 'Third step',
      order: 2,
      is_complete: false,
    };
    const fake = createFakeDb([[created]]);
    const milestone = await createMilestoneModule(fake.db).addMilestone(USER_ID, GOAL_ID, {
      title: '  Third step  ',
    });

    expect(milestone).toEqual({
      id: MILESTONE_ID,
      goalId: GOAL_ID,
      title: 'Third step',
      order: 2,
      isComplete: false,
    });
    expect(fake.select).not.toHaveBeenCalled();
    expect(fake.execute).toHaveBeenCalledTimes(1);
    expect(fake.transaction).not.toHaveBeenCalled();
  });

  it('batches concurrent adds for the same user and goal into one insert', async () => {
    const first = {
      owned_id: GOAL_ID,
      id: MILESTONE_ID,
      goal_id: GOAL_ID,
      title: 'First step',
      order: 0,
      is_complete: false,
    };
    const second = {
      owned_id: GOAL_ID,
      id: MILESTONE_ID_2,
      goal_id: GOAL_ID,
      title: 'Second step',
      order: 1,
      is_complete: false,
    };
    const fake = createFakeDb([]);
    fake.execute.mockImplementation(async () => [first, second]);
    const adapter = createMilestoneModule(fake.db);

    const [a, b] = await Promise.all([
      adapter.addMilestone(USER_ID, GOAL_ID, { title: 'First step' }),
      adapter.addMilestone(USER_ID, GOAL_ID, { title: 'Second step' }),
    ]);

    expect(a).toEqual({
      id: MILESTONE_ID,
      goalId: GOAL_ID,
      title: 'First step',
      order: 0,
      isComplete: false,
    });
    expect(b).toEqual({
      id: MILESTONE_ID_2,
      goalId: GOAL_ID,
      title: 'Second step',
      order: 1,
      isComplete: false,
    });
    expect(fake.execute).toHaveBeenCalledTimes(1);
    expect(fake.transaction).not.toHaveBeenCalled();
  });

  it('retries the whole batch when a concurrent insert wins an order', async () => {
    const first = {
      owned_id: GOAL_ID,
      id: MILESTONE_ID,
      goal_id: GOAL_ID,
      title: 'First step',
      order: 4,
      is_complete: false,
    };
    const second = {
      owned_id: GOAL_ID,
      id: MILESTONE_ID_2,
      goal_id: GOAL_ID,
      title: 'Second step',
      order: 5,
      is_complete: false,
    };
    const fake = createFakeDb([]);
    let attempt = 0;
    fake.execute.mockImplementation(async () => {
      attempt += 1;
      if (attempt === 1) throw { code: '23505' };
      return [first, second];
    });
    const adapter = createMilestoneModule(fake.db);

    const [a, b] = await Promise.all([
      adapter.addMilestone(USER_ID, GOAL_ID, { title: 'First step' }),
      adapter.addMilestone(USER_ID, GOAL_ID, { title: 'Second step' }),
    ]);

    expect([a.order, b.order]).toEqual([4, 5]);
    expect(fake.execute).toHaveBeenCalledTimes(2);
    expect(fake.transaction).not.toHaveBeenCalled();
  });

  it('rejects the batch when the insert returns fewer rows than queued', async () => {
    const fake = createFakeDb([]);
    fake.execute.mockImplementation(async () => [
      {
        owned_id: GOAL_ID,
        id: MILESTONE_ID,
        goal_id: GOAL_ID,
        title: 'First step',
        order: 0,
        is_complete: false,
      },
    ]);
    const adapter = createMilestoneModule(fake.db);

    const results = await Promise.allSettled([
      adapter.addMilestone(USER_ID, GOAL_ID, { title: 'First step' }),
      adapter.addMilestone(USER_ID, GOAL_ID, { title: 'Second step' }),
    ]);

    expect(results[0].status).toBe('rejected');
    expect(results[1].status).toBe('rejected');
    for (const result of results) {
      if (result.status === 'rejected') {
        expect(result.reason).toBeInstanceOf(DomainError);
        expect((result.reason as DomainError).code).toBe('DATABASE_ERROR');
      }
    }
    expect(fake.execute).toHaveBeenCalledTimes(1);
  });

  it('retries when a concurrent insert wins the order', async () => {
    const created = {
      owned_id: GOAL_ID,
      id: MILESTONE_ID,
      goal_id: GOAL_ID,
      title: 'Sixth step',
      order: 6,
      is_complete: false,
    };
    const fake = createFakeDb([]);
    let attempt = 0;
    fake.execute.mockImplementation(async () => {
      attempt += 1;
      if (attempt === 1) throw { code: '23505' };
      return [created];
    });

    const milestone = await createMilestoneModule(fake.db).addMilestone(USER_ID, GOAL_ID, {
      title: 'Sixth step',
    });

    expect(milestone).toEqual({
      id: MILESTONE_ID,
      goalId: GOAL_ID,
      title: 'Sixth step',
      order: 6,
      isComplete: false,
    });
    expect(fake.execute).toHaveBeenCalledTimes(2);
    expect(fake.transaction).not.toHaveBeenCalled();
  });

  it('returns DATABASE_ERROR when the owned insert-select returns no inserted row', async () => {
    const fake = createFakeDb([[{ owned_id: GOAL_ID }]]);

    await expectDomainError(
      createMilestoneModule(fake.db).addMilestone(USER_ID, GOAL_ID, { title: 'Step' }),
      'DATABASE_ERROR',
    );

    expect(fake.execute).toHaveBeenCalledTimes(1);
    expect(fake.transaction).not.toHaveBeenCalled();
  });

  it('rejects invalid goals, ownership, input, and missing insert rows', async () => {
    const adapter = createMilestoneModule(createFakeDb([[]]).db);

    await expectDomainError(adapter.addMilestone(USER_ID, 'bad', { title: 'Step' }), 'NOT_FOUND');
    await expectDomainError(adapter.addMilestone(USER_ID, GOAL_ID, { title: 'Step' }), 'NOT_FOUND');

    const invalid = createMilestoneModule(createFakeDb([]).db);
    const error = await expectDomainError(
      invalid.addMilestone(USER_ID, GOAL_ID, { title: ' ' }),
      'VALIDATION_ERROR',
    );
    expect(error.fieldErrors).toEqual({ title: 'Enter a milestone title.' });

    const empty = createMilestoneModule(createFakeDb([[{ owned_id: GOAL_ID }]]).db);
    await expectDomainError(
      empty.addMilestone(USER_ID, GOAL_ID, { title: 'Step' }),
      'DATABASE_ERROR',
    );
  });

  it('lists milestones and enforces goal ownership', async () => {
    const fake = createFakeDb([[{ id: GOAL_ID }], [makeMilestone()], [{ value: 1 }], []]);
    const adapter = createMilestoneModule(fake.db);

    expect(await adapter.listMilestones(USER_ID, GOAL_ID)).toEqual({
      items: [expect.objectContaining({ id: MILESTONE_ID })],
      total: 1,
      limit: 20,
      offset: 0,
    });
    await expectDomainError(adapter.listMilestones(USER_ID, GOAL_ID), 'NOT_FOUND');
    await expectDomainError(adapter.listMilestones(USER_ID, 'bad'), 'NOT_FOUND');
  });

  it('sets milestone completion for owned milestones', async () => {
    const updated = makeMilestone({ isComplete: true });
    const fake = createFakeDb([[{ id: MILESTONE_ID }], [updated]]);
    const adapter = createMilestoneModule(fake.db);

    expect(await adapter.setMilestoneComplete(USER_ID, MILESTONE_ID, true)).toEqual(updated);
    expect(fake.setCalls[0]).toEqual({ isComplete: true });
    await expectDomainError(adapter.setMilestoneComplete(USER_ID, 'bad', true), 'NOT_FOUND');

    const unowned = createMilestoneModule(createFakeDb([[]]).db);
    await expectDomainError(unowned.setMilestoneComplete(USER_ID, MILESTONE_ID, true), 'NOT_FOUND');

    const missing = createMilestoneModule(createFakeDb([[{ id: MILESTONE_ID }], []]).db);
    await expectDomainError(missing.setMilestoneComplete(USER_ID, MILESTONE_ID, true), 'NOT_FOUND');
  });
});

describe('task adapter', () => {
  it('exposes default module functions', () => {
    expect(typeof taskModule.createTask).toBe('function');
    expect(typeof taskModule.listTasks).toBe('function');
    expect(typeof taskModule.updateTask).toBe('function');
    expect(typeof taskModule.toggleTaskComplete).toBe('function');
  });

  it('creates a task under an owned goal and optional milestone', async () => {
    const created = makeTask({
      milestoneId: MILESTONE_ID,
      priority: 'high',
      dueDate: '2026-12-26',
    });
    const fake = createFakeDb([[{ id: GOAL_ID }], [{ id: MILESTONE_ID }], [created]]);
    const task = await createTaskModule(fake.db).createTask(USER_ID, {
      goalId: GOAL_ID,
      milestoneId: MILESTONE_ID,
      title: ' Ship it ',
      description: '',
      priority: 'high',
      dueDate: '2026-12-26',
    });

    expect(task).toEqual(created);
    expect(fake.valuesCalls[0]).toEqual({
      goalId: GOAL_ID,
      milestoneId: MILESTONE_ID,
      title: 'Ship it',
      description: null,
      priority: 'high',
      dueDate: '2026-12-26',
    });
  });

  it('defaults optional task fields and validates input', async () => {
    const created = makeTask();
    const fake = createFakeDb([[{ id: GOAL_ID }], [created]]);
    const task = await createTaskModule(fake.db).createTask(USER_ID, {
      goalId: GOAL_ID,
      title: 'Write tests',
    });

    expect(task.id).toBe(TASK_ID);
    expect(fake.valuesCalls[0]).toMatchObject({
      milestoneId: null,
      description: null,
      priority: 'medium',
      dueDate: null,
    });

    const invalid = createTaskModule(createFakeDb([]).db);
    const error = await expectDomainError(
      invalid.createTask(USER_ID, { goalId: 'bad', title: '', priority: 'urgent' }),
      'VALIDATION_ERROR',
    );
    expect(error.fieldErrors).toMatchObject({
      title: 'Enter a task title.',
      goalId: 'Choose a valid goal.',
      priority: 'Choose high, medium, or low priority.',
    });
  });

  it('rejects unowned goals, foreign milestones, and missing insert rows', async () => {
    await expectDomainError(
      createTaskModule(createFakeDb([[]]).db).createTask(USER_ID, {
        goalId: GOAL_ID,
        title: 'Task',
      }),
      'NOT_FOUND',
    );
    await expectDomainError(
      createTaskModule(createFakeDb([[{ id: GOAL_ID }], []]).db).createTask(USER_ID, {
        goalId: GOAL_ID,
        milestoneId: MILESTONE_ID,
        title: 'Task',
      }),
      'INVALID_RELATION',
    );
    await expectDomainError(
      createTaskModule(createFakeDb([[{ id: GOAL_ID }], []]).db).createTask(USER_ID, {
        goalId: GOAL_ID,
        title: 'Task',
      }),
      'DATABASE_ERROR',
    );
  });

  it('validates task query filters and lists with pagination', async () => {
    const fake = createFakeDb([[{ tasks: makeTask() }], [{ value: 1 }]]);
    const adapter = createTaskModule(fake.db);

    expect(
      await adapter.listTasks(USER_ID, {
        goalId: GOAL_ID,
        milestoneId: MILESTONE_ID,
        isComplete: false,
        limit: 10,
        offset: 5,
      }),
    ).toEqual({
      items: [expect.objectContaining({ id: TASK_ID })],
      total: 1,
      limit: 10,
      offset: 5,
    });

    const noDb = createTaskModule(createFakeDb([]).db);
    await expectDomainError(noDb.listTasks(USER_ID, { goalId: 'bad' }), 'VALIDATION_ERROR');
    await expectDomainError(noDb.listTasks(USER_ID, { milestoneId: 'bad' }), 'VALIDATION_ERROR');
    await expectDomainError(
      noDb.listTasks(USER_ID, { isComplete: 'yes' as unknown as boolean }),
      'VALIDATION_ERROR',
    );
  });

  it('updates tasks, checking moved goals and milestones', async () => {
    const existing = makeTask({ milestoneId: MILESTONE_ID });
    const updated = makeTask({ goalId: GOAL_ID_2, milestoneId: MILESTONE_ID_2, title: 'Moved' });
    const fake = createFakeDb([
      [{ tasks: existing }],
      [{ id: GOAL_ID_2 }],
      [{ id: MILESTONE_ID_2 }],
      [updated],
    ]);
    const adapter = createTaskModule(fake.db);

    expect(
      await adapter.updateTask(USER_ID, TASK_ID, {
        goalId: GOAL_ID_2,
        milestoneId: MILESTONE_ID_2,
        title: 'Moved',
      }),
    ).toEqual(updated);
    expect(fake.setCalls[0]).toEqual({
      goalId: GOAL_ID_2,
      milestoneId: MILESTONE_ID_2,
      title: 'Moved',
    });

    await expectDomainError(adapter.updateTask(USER_ID, 'bad', { title: 'x' }), 'NOT_FOUND');
    await expectDomainError(adapter.updateTask(USER_ID, TASK_ID, {}), 'VALIDATION_ERROR');

    const missing = createTaskModule(createFakeDb([[]]).db);
    await expectDomainError(missing.updateTask(USER_ID, TASK_ID, { title: 'x' }), 'NOT_FOUND');

    const vanished = createTaskModule(createFakeDb([[{ tasks: makeTask() }], []]).db);
    await expectDomainError(vanished.updateTask(USER_ID, TASK_ID, { title: 'Gone' }), 'NOT_FOUND');
  });

  it('toggles task completion for owned tasks', async () => {
    const updated = makeTask({ isComplete: true });
    const fake = createFakeDb([[{ tasks: makeTask() }], [updated]]);
    const adapter = createTaskModule(fake.db);

    expect(await adapter.toggleTaskComplete(USER_ID, TASK_ID, true)).toEqual(updated);
    expect(fake.setCalls[0]).toEqual({ isComplete: true });
    await expectDomainError(adapter.toggleTaskComplete(USER_ID, 'bad', true), 'NOT_FOUND');
    await expectDomainError(
      adapter.toggleTaskComplete(USER_ID, TASK_ID, 'yes' as unknown as boolean),
      'VALIDATION_ERROR',
    );

    const missing = createTaskModule(createFakeDb([[]]).db);
    await expectDomainError(missing.toggleTaskComplete(USER_ID, TASK_ID, true), 'NOT_FOUND');
    const emptyUpdate = createTaskModule(createFakeDb([[{ tasks: makeTask() }], []]).db);
    await expectDomainError(emptyUpdate.toggleTaskComplete(USER_ID, TASK_ID, true), 'NOT_FOUND');
  });
});

describe('daily plan adapter', () => {
  it('exposes default module functions', () => {
    expect(typeof dailyPlanModule.buildDailyPlan).toBe('function');
  });

  it('rejects invalid dates without querying', async () => {
    const fake = createFakeDb([]);
    await expectDomainError(
      createDailyPlanModule(fake.db).buildDailyPlan(USER_ID, '2026-02-30'),
      'VALIDATION_ERROR',
    );
    expect(fake.select).not.toHaveBeenCalled();
  });

  it('orders due tasks by priority and paginates the result', async () => {
    const rows = [
      { tasks: makeTask({ id: 'low', priority: 'low', dueDate: '2026-12-26' }) },
      { tasks: makeTask({ id: 'high', priority: 'high', dueDate: '2026-12-26' }) },
      { tasks: makeTask({ id: 'medium', priority: 'medium', dueDate: '2026-12-25' }) },
    ];
    const fake = createFakeDb([rows]);
    const page = await createDailyPlanModule(fake.db).buildDailyPlan(USER_ID, '2026-12-26', {
      limit: 2,
      offset: 1,
    });

    expect(page).toMatchObject({
      total: 3,
      limit: 2,
      offset: 1,
    });
    expect(page.items.map((task) => task.id)).toEqual(['medium', 'low']);
  });
});

describe('analytics adapter', () => {
  it('combines dashboard counts and daily trends', async () => {
    const fake = createFakeDb([
      [{ value: 2 }],
      [{ total: 3, completed: 1 }],
      [
        { day: '2026-12-26', created: 2, completed: 1 },
        { day: '2026-12-25', created: 1, completed: 0 },
      ],
    ]);

    const data = await createAnalyticsModule(fake.db).computeDashboardAndTrends(
      USER_ID,
      '2026-12-26',
    );

    expect(data.summary).toEqual({
      totalGoals: 2,
      totalTasks: 3,
      completedTasks: 1,
      completionRate: 1 / 3,
    });
    expect(data.trends.last7[6]).toEqual({ date: '2026-12-26', created: 2, completed: 1 });
    expect(data.trends.last7[5]).toEqual({ date: '2026-12-25', created: 1, completed: 0 });
  });

  it('rejects an invalid date before reading', async () => {
    await expectDomainError(
      createAnalyticsModule(createFakeDb([]).db).computeDashboardAndTrends(USER_ID, 'bad'),
      'VALIDATION_ERROR',
    );
  });
});
