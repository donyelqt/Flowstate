import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DomainError } from '@/lib/domain';
import type { FocusSession } from '@/server/db/schema';

const {
  requireUserIdMock,
  revalidatePathMock,
  startFocusSessionMock,
  stopFocusSessionMock,
  getActiveFocusSessionMock,
  listFocusSessionsMock,
} = vi.hoisted(() => ({
  requireUserIdMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  startFocusSessionMock: vi.fn(),
  stopFocusSessionMock: vi.fn(),
  getActiveFocusSessionMock: vi.fn(),
  listFocusSessionsMock: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock('@/server/session', () => ({
  requireUserId: requireUserIdMock,
}));

vi.mock('@/server/db/adapters/focus', () => ({
  focusModule: {
    startFocusSession: startFocusSessionMock,
    stopFocusSession: stopFocusSessionMock,
    getActiveFocusSession: getActiveFocusSessionMock,
    listFocusSessions: listFocusSessionsMock,
  },
}));

import {
  getActiveFocusSessionAction,
  listFocusSessionsAction,
  startFocusSessionAction,
  stopFocusSessionAction,
} from '@/server/actions/focus';

const USER_ID = 'user-1';
const TASK_ID = '11111111-1111-4111-8111-111111111111';
const SESSION_ID = '22222222-2222-4222-8222-222222222222';
const STARTED_AT = new Date('2026-12-30T08:00:00.000Z');
const ENDED_AT = new Date('2026-12-30T09:00:00.000Z');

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

describe('focus server actions', () => {
  beforeEach(() => {
    requireUserIdMock.mockReset();
    revalidatePathMock.mockReset();
    startFocusSessionMock.mockReset();
    stopFocusSessionMock.mockReset();
    getActiveFocusSessionMock.mockReset();
    listFocusSessionsMock.mockReset();
    requireUserIdMock.mockResolvedValue(USER_ID);
  });

  it('returns UNAUTHENTICATED from every action without calling the adapter', async () => {
    requireUserIdMock.mockRejectedValue(new DomainError('UNAUTHENTICATED', 'Sign in to continue.'));

    await expect(startFocusSessionAction({ taskId: TASK_ID })).resolves.toEqual({
      ok: false,
      error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' },
    });
    await expect(stopFocusSessionAction({ sessionId: SESSION_ID })).resolves.toEqual({
      ok: false,
      error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' },
    });
    await expect(getActiveFocusSessionAction()).resolves.toEqual({
      ok: false,
      error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' },
    });
    await expect(listFocusSessionsAction()).resolves.toEqual({
      ok: false,
      error: { code: 'UNAUTHENTICATED', message: 'Sign in to continue.' },
    });

    expect(startFocusSessionMock).not.toHaveBeenCalled();
    expect(stopFocusSessionMock).not.toHaveBeenCalled();
    expect(getActiveFocusSessionMock).not.toHaveBeenCalled();
    expect(listFocusSessionsMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('validates start input and returns field errors before calling the adapter', async () => {
    await expect(startFocusSessionAction({ taskId: 'not-a-uuid' })).resolves.toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Check the highlighted fields.',
        fieldErrors: { taskId: 'Choose a valid task.' },
      },
    });
    await expect(startFocusSessionAction(null)).resolves.toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Check the highlighted fields.',
        fieldErrors: { taskId: 'Choose a task.' },
      },
    });

    expect(startFocusSessionMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('validates stop input and returns field errors before calling the adapter', async () => {
    await expect(stopFocusSessionAction({ sessionId: 'not-a-uuid' })).resolves.toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Check the highlighted fields.',
        fieldErrors: { sessionId: 'Choose a valid focus session.' },
      },
    });
    await expect(stopFocusSessionAction(undefined)).resolves.toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Check the highlighted fields.',
        fieldErrors: { sessionId: 'Choose a focus session.' },
      },
    });

    expect(stopFocusSessionMock).not.toHaveBeenCalled();
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('starts a focus session with validated input and revalidates the focus page', async () => {
    const session = makeSession();
    startFocusSessionMock.mockResolvedValue(session);

    await expect(startFocusSessionAction({ taskId: `  ${TASK_ID}  ` })).resolves.toEqual({
      ok: true,
      data: session,
    });

    expect(startFocusSessionMock).toHaveBeenCalledWith(USER_ID, { taskId: TASK_ID });
    expect(revalidatePathMock).toHaveBeenCalledWith('/focus');
  });

  it('stops a focus session and revalidates the focus page', async () => {
    const session = makeSession({ endedAt: ENDED_AT });
    stopFocusSessionMock.mockResolvedValue(session);

    await expect(stopFocusSessionAction({ sessionId: SESSION_ID })).resolves.toEqual({
      ok: true,
      data: session,
    });

    expect(stopFocusSessionMock).toHaveBeenCalledWith(USER_ID, SESSION_ID);
    expect(revalidatePathMock).toHaveBeenCalledWith('/focus');
  });

  it('maps adapter domain errors and unexpected failures without throwing', async () => {
    startFocusSessionMock.mockRejectedValue(
      new DomainError('CONFLICT', 'A focus session is already running.'),
    );
    stopFocusSessionMock.mockRejectedValue(new Error('connection reset'));
    getActiveFocusSessionMock.mockRejectedValue(new Error('connection reset'));
    listFocusSessionsMock.mockRejectedValue(new DomainError('NOT_FOUND', 'Task not found.'));

    await expect(startFocusSessionAction({ taskId: TASK_ID })).resolves.toEqual({
      ok: false,
      error: { code: 'CONFLICT', message: 'A focus session is already running.' },
    });
    await expect(stopFocusSessionAction({ sessionId: SESSION_ID })).resolves.toEqual({
      ok: false,
      error: { code: 'DATABASE_ERROR', message: 'Could not stop focus session.' },
    });
    await expect(getActiveFocusSessionAction()).resolves.toEqual({
      ok: false,
      error: { code: 'DATABASE_ERROR', message: 'Could not load active focus session.' },
    });
    await expect(listFocusSessionsAction({ taskId: TASK_ID })).resolves.toEqual({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Task not found.' },
    });

    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('returns the active session and null when none is running', async () => {
    const session = makeSession();
    getActiveFocusSessionMock.mockResolvedValueOnce(session).mockResolvedValueOnce(null);

    await expect(getActiveFocusSessionAction()).resolves.toEqual({ ok: true, data: session });
    await expect(getActiveFocusSessionAction()).resolves.toEqual({ ok: true, data: null });

    expect(getActiveFocusSessionMock).toHaveBeenCalledWith(USER_ID);
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('lists focus sessions with the supplied query and returns the page', async () => {
    const session = makeSession({ endedAt: ENDED_AT });
    const page = {
      items: [session],
      total: 1,
      limit: 20,
      offset: 0,
    };
    listFocusSessionsMock.mockResolvedValue(page);

    await expect(listFocusSessionsAction({ taskId: TASK_ID, limit: 10 })).resolves.toEqual({
      ok: true,
      data: page,
    });
    await expect(listFocusSessionsAction()).resolves.toEqual({
      ok: true,
      data: page,
    });

    expect(listFocusSessionsMock).toHaveBeenNthCalledWith(1, USER_ID, {
      taskId: TASK_ID,
      limit: 10,
    });
    expect(listFocusSessionsMock).toHaveBeenNthCalledWith(2, USER_ID, undefined);
  });
});
