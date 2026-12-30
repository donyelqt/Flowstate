import { afterEach, describe, expect, it, vi } from 'vitest';

import { DomainError, isDomainError } from '@/lib/domain';
import { createFocusModule, focusModule } from '@/server/db/adapters/focus';
import type { Database } from '@/server/db';
import type { FocusSession } from '@/server/db/schema';

const USER_ID = 'user-1';
const TASK_ID = '11111111-1111-4111-8111-111111111111';
const SESSION_ID = '22222222-2222-4222-8222-222222222222';
const STARTED_AT = new Date('2026-12-30T08:00:00.000Z');
const ENDED_AT = new Date('2026-12-30T09:00:00.000Z');

type Chain = PromiseLike<unknown> & {
  from: (...args: unknown[]) => Chain;
  innerJoin: (...args: unknown[]) => Chain;
  where: (...args: unknown[]) => Chain;
  orderBy: (...args: unknown[]) => Chain;
  limit: (...args: unknown[]) => Chain;
  offset: (...args: unknown[]) => Chain;
  values: (...args: unknown[]) => Chain;
  set: (...args: unknown[]) => Chain;
  returning: () => Promise<unknown>;
};

type FakeDb = {
  db: Database;
  select: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  valuesCalls: unknown[];
  setCalls: unknown[];
  orderByCalls: unknown[][];
  limitCalls: unknown[];
  offsetCalls: unknown[];
};

function createFakeDb(results: unknown[]): FakeDb {
  const queue = [...results];
  const valuesCalls: unknown[] = [];
  const setCalls: unknown[] = [];
  const orderByCalls: unknown[][] = [];
  const limitCalls: unknown[] = [];
  const offsetCalls: unknown[] = [];

  const toPromise = (result: unknown) =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result);

  const createChain = (result: unknown): Chain => {
    const node: Chain = {
      from: () => node,
      innerJoin: () => node,
      where: () => node,
      orderBy: (...args: unknown[]) => {
        orderByCalls.push(args);
        return node;
      },
      limit: (...args: unknown[]) => {
        limitCalls.push(args);
        return node;
      },
      offset: (...args: unknown[]) => {
        offsetCalls.push(args);
        return node;
      },
      values: (values: unknown) => {
        valuesCalls.push(values);
        return node;
      },
      set: (values: unknown) => {
        setCalls.push(values);
        return node;
      },
      returning: () => toPromise(result),
      then: (onFulfilled, onRejected) => toPromise(result).then(onFulfilled, onRejected),
    };

    return node;
  };

  const next = () => createChain(queue.shift());
  const select = vi.fn(() => next());
  const insert = vi.fn(() => next());
  const update = vi.fn(() => next());
  const db: Database = Object.assign(Object.create(null), {
    select,
    insert,
    update,
    delete: vi.fn(() => next()),
    execute: vi.fn(async () => queue.shift()),
  });

  return {
    db,
    select,
    insert,
    update,
    valuesCalls,
    setCalls,
    orderByCalls,
    limitCalls,
    offsetCalls,
  };
}

function makeSession(overrides: Partial<FocusSession> = {}): FocusSession {
  return {
    id: SESSION_ID,
    userId: USER_ID,
    taskId: TASK_ID,
    startedAt: STARTED_AT,
    endedAt: null,
    createdAt: STARTED_AT,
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
    expect(isDomainError(error)).toBe(true);

    if (error instanceof DomainError) {
      expect(error.code).toBe(code);
      return error;
    }

    throw error;
  }

  throw new Error(`Expected DomainError with code ${code}`);
}

describe('focus adapter', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('exposes default module functions', () => {
    expect(typeof focusModule.startFocusSession).toBe('function');
    expect(typeof focusModule.stopFocusSession).toBe('function');
    expect(typeof focusModule.getActiveFocusSession).toBe('function');
    expect(typeof focusModule.listFocusSessions).toBe('function');
  });

  it('validates start input and requires an owned task', async () => {
    const invalidFake = createFakeDb([]);
    const invalidError = await expectDomainError(
      createFocusModule(invalidFake.db).startFocusSession(USER_ID, { taskId: 'bad' }),
      'VALIDATION_ERROR',
    );
    expect(invalidError.fieldErrors).toEqual({ taskId: 'Choose a valid task.' });
    expect(invalidFake.select).not.toHaveBeenCalled();
    expect(invalidFake.insert).not.toHaveBeenCalled();

    const unownedFake = createFakeDb([[]]);
    const unownedError = await expectDomainError(
      createFocusModule(unownedFake.db).startFocusSession(USER_ID, { taskId: TASK_ID }),
      'NOT_FOUND',
    );
    expect(unownedError.message).toBe('Task not found.');
    expect(unownedFake.select).toHaveBeenCalledTimes(1);
    expect(unownedFake.insert).not.toHaveBeenCalled();
  });

  it('starts a focus session for an owned task', async () => {
    const session = makeSession();
    const fake = createFakeDb([[{ id: TASK_ID }], [session]]);

    await expect(
      createFocusModule(fake.db).startFocusSession(USER_ID, { taskId: ` ${TASK_ID} ` }),
    ).resolves.toEqual(session);

    expect(fake.select).toHaveBeenCalledTimes(1);
    expect(fake.insert).toHaveBeenCalledTimes(1);
    expect(fake.valuesCalls[0]).toMatchObject({
      userId: USER_ID,
      taskId: TASK_ID,
      startedAt: expect.any(Date),
    });
  });

  it('maps start database conflicts, missing tasks, empty rows, and unknown errors', async () => {
    const directConflict = Object.assign(new Error('duplicate'), { code: '23505' });
    const conflictError = await expectDomainError(
      createFocusModule(createFakeDb([[{ id: TASK_ID }], directConflict]).db).startFocusSession(
        USER_ID,
        { taskId: TASK_ID },
      ),
      'CONFLICT',
    );
    expect(conflictError.message).toBe(
      'A focus session is already running. Stop it before starting another.',
    );

    const nestedConflict = new Error('duplicate', { cause: { code: '23505' } });
    await expectDomainError(
      createFocusModule(createFakeDb([[{ id: TASK_ID }], nestedConflict]).db).startFocusSession(
        USER_ID,
        { taskId: TASK_ID },
      ),
      'CONFLICT',
    );

    const foreignKeyError = Object.assign(new Error('foreign key'), { code: '23503' });
    await expectDomainError(
      createFocusModule(createFakeDb([[{ id: TASK_ID }], foreignKeyError]).db).startFocusSession(
        USER_ID,
        { taskId: TASK_ID },
      ),
      'NOT_FOUND',
    );

    await expectDomainError(
      createFocusModule(createFakeDb([[{ id: TASK_ID }], []]).db).startFocusSession(USER_ID, {
        taskId: TASK_ID,
      }),
      'DATABASE_ERROR',
    );

    await expect(
      createFocusModule(
        createFakeDb([[{ id: TASK_ID }], new Error('connection reset')]).db,
      ).startFocusSession(USER_ID, { taskId: TASK_ID }),
    ).rejects.toThrow('connection reset');
  });

  it('stops an owned running session once and guarantees a positive duration', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-30T08:30:00.000Z'));

    const running = makeSession();
    const stopped = makeSession({ endedAt: new Date('2026-12-30T08:30:00.000Z') });
    const fake = createFakeDb([[running], [stopped]]);

    await expect(createFocusModule(fake.db).stopFocusSession(USER_ID, SESSION_ID)).resolves.toEqual(
      stopped,
    );

    expect(fake.update).toHaveBeenCalledTimes(1);
    expect(fake.setCalls[0]).toEqual({ endedAt: new Date('2026-12-30T08:30:00.000Z') });

    const futureSession = makeSession({
      startedAt: new Date('2026-12-30T10:00:00.000Z'),
    });
    const futureStopped = makeSession({
      startedAt: futureSession.startedAt,
      endedAt: new Date(futureSession.startedAt.getTime() + 1),
    });
    const futureFake = createFakeDb([[futureSession], [futureStopped]]);

    await expect(
      createFocusModule(futureFake.db).stopFocusSession(USER_ID, SESSION_ID),
    ).resolves.toEqual(futureStopped);
    expect(futureFake.setCalls[0]).toEqual({
      endedAt: new Date(futureSession.startedAt.getTime() + 1),
    });
  });

  it('rejects malformed, missing, already-ended, and concurrently stopped sessions', async () => {
    const malformedFake = createFakeDb([]);
    await expectDomainError(
      createFocusModule(malformedFake.db).stopFocusSession(USER_ID, 'not-a-uuid'),
      'NOT_FOUND',
    );
    expect(malformedFake.select).not.toHaveBeenCalled();

    await expectDomainError(
      createFocusModule(createFakeDb([[]]).db).stopFocusSession(USER_ID, SESSION_ID),
      'NOT_FOUND',
    );

    const endedError = await expectDomainError(
      createFocusModule(createFakeDb([[makeSession({ endedAt: ENDED_AT })]]).db).stopFocusSession(
        USER_ID,
        SESSION_ID,
      ),
      'CONFLICT',
    );
    expect(endedError.message).toBe('This focus session has already ended.');

    const raceError = await expectDomainError(
      createFocusModule(createFakeDb([[makeSession()], []]).db).stopFocusSession(
        USER_ID,
        SESSION_ID,
      ),
      'CONFLICT',
    );
    expect(raceError.message).toBe('This focus session has already ended.');
  });

  it('returns the active session or null when none is running', async () => {
    const session = makeSession();
    const activeFake = createFakeDb([[session]]);

    await expect(createFocusModule(activeFake.db).getActiveFocusSession(USER_ID)).resolves.toEqual(
      session,
    );
    expect(activeFake.select).toHaveBeenCalledTimes(1);

    await expect(
      createFocusModule(createFakeDb([[]]).db).getActiveFocusSession(USER_ID),
    ).resolves.toBeNull();
  });

  it('lists focus sessions with filters, ordering, and shared pagination limits', async () => {
    const session = makeSession({ endedAt: ENDED_AT });
    const fake = createFakeDb([[session], [{ value: 1 }]]);
    const adapter = createFocusModule(fake.db);

    await expect(
      adapter.listFocusSessions(USER_ID, { taskId: TASK_ID, limit: 10, offset: 5 }),
    ).resolves.toEqual({
      items: [session],
      total: 1,
      limit: 10,
      offset: 5,
    });

    expect(fake.select).toHaveBeenCalledTimes(2);
    expect(fake.orderByCalls).toHaveLength(1);
    expect(fake.limitCalls).toEqual([[10]]);
    expect(fake.offsetCalls).toEqual([[5]]);

    const defaultsFake = createFakeDb([[], [{ value: 0 }]]);
    await expect(
      createFocusModule(defaultsFake.db).listFocusSessions(USER_ID, { limit: 500, offset: -10 }),
    ).resolves.toEqual({
      items: [],
      total: 0,
      limit: 100,
      offset: 0,
    });
    expect(defaultsFake.limitCalls).toEqual([[100]]);
    expect(defaultsFake.offsetCalls).toEqual([[0]]);

    await expect(
      createFocusModule(createFakeDb([[], []]).db).listFocusSessions(USER_ID),
    ).resolves.toEqual({
      items: [],
      total: 0,
      limit: 20,
      offset: 0,
    });
  });

  it('rejects invalid task filters before querying', async () => {
    const fake = createFakeDb([]);
    const error = await expectDomainError(
      createFocusModule(fake.db).listFocusSessions(USER_ID, { taskId: 'not-a-uuid' }),
      'VALIDATION_ERROR',
    );

    expect(error.message).toBe('Choose a valid task.');
    expect(fake.select).not.toHaveBeenCalled();
  });
});
