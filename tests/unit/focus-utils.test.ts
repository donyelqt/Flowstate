import { describe, expect, it } from 'vitest';

import {
  formatFocusDuration,
  formatFocusTimer,
  getActiveFocusElapsedMs,
  getFocusDurationMs,
  getTrackedTimeByTask,
  getTrackedTimeForTask,
  sumCompletedFocusDurations,
  validateStartFocusSessionInput,
  validateStopFocusSessionInput,
} from '@/lib/focusUtils';
import type { FocusSession } from '@/server/db/schema';

const USER_ID = 'user-1';
const TASK_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_TASK_ID = '22222222-2222-4222-8222-222222222222';
const SESSION_ID = '33333333-3333-4333-8333-333333333333';

const START = new Date('2026-12-30T08:00:00.000Z');
const ONE_HOUR_LATER = new Date('2026-12-30T09:00:00.000Z');
const THREE_HOURS_THIRTY_LATER = new Date('2026-12-30T11:30:00.000Z');

function makeSession(overrides: Partial<FocusSession> = {}): FocusSession {
  return {
    id: SESSION_ID,
    userId: USER_ID,
    taskId: TASK_ID,
    startedAt: START,
    endedAt: ONE_HOUR_LATER,
    createdAt: START,
    ...overrides,
  };
}

describe('focus session validation', () => {
  it('accepts a valid start input object and trims the task id', () => {
    expect(validateStartFocusSessionInput({ taskId: `  ${TASK_ID}  ` })).toEqual({
      success: true,
      data: { taskId: TASK_ID },
    });
  });

  it('wraps a raw start task id string', () => {
    expect(validateStartFocusSessionInput(TASK_ID)).toEqual({
      success: true,
      data: { taskId: TASK_ID },
    });
  });

  it('rejects missing, blank, invalid, and non-string start task ids', () => {
    expect(validateStartFocusSessionInput({})).toEqual({
      success: false,
      errors: { taskId: 'Choose a task.' },
      firstField: 'taskId',
    });
    expect(validateStartFocusSessionInput({ taskId: '   ' })).toEqual({
      success: false,
      errors: { taskId: 'Choose a task.' },
      firstField: 'taskId',
    });
    expect(validateStartFocusSessionInput({ taskId: 'not-a-uuid' })).toEqual({
      success: false,
      errors: { taskId: 'Choose a valid task.' },
      firstField: 'taskId',
    });
    expect(validateStartFocusSessionInput(null)).toEqual({
      success: false,
      errors: { taskId: 'Choose a task.' },
      firstField: 'taskId',
    });
    expect(validateStartFocusSessionInput(42)).toEqual({
      success: false,
      errors: { taskId: 'Choose a task.' },
      firstField: 'taskId',
    });
    expect(validateStartFocusSessionInput([TASK_ID])).toEqual({
      success: false,
      errors: { taskId: 'Choose a task.' },
      firstField: 'taskId',
    });
  });

  it('accepts a valid stop input object and wraps a raw session id', () => {
    expect(validateStopFocusSessionInput({ sessionId: SESSION_ID })).toEqual({
      success: true,
      data: { sessionId: SESSION_ID },
    });
    expect(validateStopFocusSessionInput(` ${SESSION_ID} `)).toEqual({
      success: true,
      data: { sessionId: SESSION_ID },
    });
  });

  it('rejects missing, blank, invalid, and non-string stop session ids', () => {
    expect(validateStopFocusSessionInput({})).toEqual({
      success: false,
      errors: { sessionId: 'Choose a focus session.' },
      firstField: 'sessionId',
    });
    expect(validateStopFocusSessionInput({ sessionId: '  ' })).toEqual({
      success: false,
      errors: { sessionId: 'Choose a focus session.' },
      firstField: 'sessionId',
    });
    expect(validateStopFocusSessionInput({ sessionId: 'not-a-uuid' })).toEqual({
      success: false,
      errors: { sessionId: 'Choose a valid focus session.' },
      firstField: 'sessionId',
    });
    expect(validateStopFocusSessionInput(undefined)).toEqual({
      success: false,
      errors: { sessionId: 'Choose a focus session.' },
      firstField: 'sessionId',
    });
  });
});

describe('focus duration helpers', () => {
  it('computes zero, negative, and multi-hour durations with fixed timestamps', () => {
    expect(getFocusDurationMs({ startedAt: START, endedAt: START })).toBe(0);
    expect(
      getFocusDurationMs({
        startedAt: ONE_HOUR_LATER,
        endedAt: START,
      }),
    ).toBe(0);
    expect(
      getFocusDurationMs({
        startedAt: START,
        endedAt: THREE_HOURS_THIRTY_LATER,
      }),
    ).toBe(12_600_000);
  });

  it('uses the supplied now for a running session and rejects invalid dates', () => {
    expect(getFocusDurationMs({ startedAt: START, endedAt: null }, ONE_HOUR_LATER)).toBe(3_600_000);
    expect(getFocusDurationMs({ startedAt: START, endedAt: null }, START)).toBe(0);
    expect(getFocusDurationMs({ startedAt: START, endedAt: null }, new Date('invalid'))).toBe(0);
    expect(getFocusDurationMs({ startedAt: new Date('invalid'), endedAt: ONE_HOUR_LATER })).toBe(0);
    expect(getFocusDurationMs({ startedAt: START, endedAt: new Date('invalid') })).toBe(0);
  });

  it('computes active elapsed time only while a session is running', () => {
    expect(getActiveFocusElapsedMs({ startedAt: START, endedAt: null }, ONE_HOUR_LATER)).toBe(
      3_600_000,
    );
    expect(
      getActiveFocusElapsedMs({ startedAt: START, endedAt: ONE_HOUR_LATER }, ONE_HOUR_LATER),
    ).toBe(0);
    expect(getActiveFocusElapsedMs({ startedAt: START, endedAt: null }, START)).toBe(0);
    expect(getActiveFocusElapsedMs({ startedAt: ONE_HOUR_LATER, endedAt: null }, START)).toBe(0);
    expect(
      getActiveFocusElapsedMs({ startedAt: new Date('invalid'), endedAt: null }, ONE_HOUR_LATER),
    ).toBe(0);
  });

  it('sums completed durations and skips running, zero, and negative sessions', () => {
    expect(
      sumCompletedFocusDurations([
        { startedAt: START, endedAt: ONE_HOUR_LATER },
        { startedAt: START, endedAt: THREE_HOURS_THIRTY_LATER },
        { startedAt: START, endedAt: null },
        { startedAt: START, endedAt: START },
        { startedAt: ONE_HOUR_LATER, endedAt: START },
      ]),
    ).toBe(16_200_000);
    expect(sumCompletedFocusDurations([])).toBe(0);
  });

  it('rolls up tracked time by task and ignores running and other-task sessions', () => {
    const sessions = [
      makeSession({ id: 'session-1', startedAt: START, endedAt: ONE_HOUR_LATER }),
      makeSession({ id: 'session-2', startedAt: START, endedAt: THREE_HOURS_THIRTY_LATER }),
      makeSession({
        id: 'session-3',
        taskId: OTHER_TASK_ID,
        startedAt: START,
        endedAt: ONE_HOUR_LATER,
      }),
      makeSession({ id: 'session-4', startedAt: START, endedAt: null }),
      makeSession({ id: 'session-5', startedAt: START, endedAt: START }),
    ];

    expect(getTrackedTimeForTask(sessions, TASK_ID)).toBe(16_200_000);
    expect(getTrackedTimeForTask(sessions, OTHER_TASK_ID)).toBe(3_600_000);
    expect(getTrackedTimeForTask(sessions, 'unknown-task')).toBe(0);
    expect(getTrackedTimeByTask(sessions)).toEqual({
      [TASK_ID]: 16_200_000,
      [OTHER_TASK_ID]: 3_600_000,
    });
    expect(getTrackedTimeByTask([])).toEqual({});
  });
});

describe('focus time formatting', () => {
  it('formats timers as HH:MM:SS', () => {
    expect(formatFocusTimer(0)).toBe('00:00:00');
    expect(formatFocusTimer(-5_000)).toBe('00:00:00');
    expect(formatFocusTimer(Number.NaN)).toBe('00:00:00');
    expect(formatFocusTimer(Number.POSITIVE_INFINITY)).toBe('00:00:00');
    expect(formatFocusTimer(59_999)).toBe('00:00:59');
    expect(formatFocusTimer(3_661_000)).toBe('01:01:01');
    expect(formatFocusTimer(129_600_000)).toBe('36:00:00');
  });

  it('formats readable durations for zero, seconds, minutes, and multi-hour sessions', () => {
    expect(formatFocusDuration(0)).toBe('0s');
    expect(formatFocusDuration(-1)).toBe('0s');
    expect(formatFocusDuration(Number.NaN)).toBe('0s');
    expect(formatFocusDuration(1_999)).toBe('1s');
    expect(formatFocusDuration(45_000)).toBe('45s');
    expect(formatFocusDuration(60_000)).toBe('1m');
    expect(formatFocusDuration(90_000)).toBe('1m 30s');
    expect(formatFocusDuration(3_600_000)).toBe('1h');
    expect(formatFocusDuration(3_661_000)).toBe('1h 1m 1s');
    expect(formatFocusDuration(12_600_000)).toBe('3h 30m');
  });
});
