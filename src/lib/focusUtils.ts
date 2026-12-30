import { z } from 'zod';

import type { FocusSession } from '@/server/db/schema';

import { isUuid } from './domain';
import type { FieldErrors, ValidationResult } from './goalUtils';

export type FocusSessionField = 'taskId' | 'sessionId';
export type StartFocusSessionData = { taskId: string };
export type StopFocusSessionData = { sessionId: string };

export type FocusSessionTiming = Pick<FocusSession, 'startedAt' | 'endedAt'>;
export type FocusSessionTracked = Pick<FocusSession, 'taskId' | 'startedAt' | 'endedAt'>;

const taskIdSchema = z
  .string({ error: 'Choose a task.' })
  .trim()
  .min(1, 'Choose a task.')
  .refine(isUuid, 'Choose a valid task.');

const sessionIdSchema = z
  .string({ error: 'Choose a focus session.' })
  .trim()
  .min(1, 'Choose a focus session.')
  .refine(isUuid, 'Choose a valid focus session.');

const startFocusSessionSchema = z.object({ taskId: taskIdSchema });
const stopFocusSessionSchema = z.object({ sessionId: sessionIdSchema });

function wrapFocusInput(input: unknown, field: FocusSessionField): unknown {
  if (typeof input === 'object' && input !== null && !Array.isArray(input)) {
    return input;
  }

  return { [field]: input };
}

function parseFocusInput<T, Field extends FocusSessionField>(
  schema: z.ZodType<T>,
  input: unknown,
  field: Field,
): ValidationResult<T, Field> {
  const result = schema.safeParse(input);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: FieldErrors<Field> = {};
  errors[field] = result.error.issues[0]?.message ?? 'Check the highlighted field.';

  return { success: false, errors, firstField: field };
}

export function validateStartFocusSessionInput(
  input: unknown,
): ValidationResult<StartFocusSessionData, 'taskId'> {
  return parseFocusInput(startFocusSessionSchema, wrapFocusInput(input, 'taskId'), 'taskId');
}

export function validateStopFocusSessionInput(
  input: unknown,
): ValidationResult<StopFocusSessionData, 'sessionId'> {
  return parseFocusInput(stopFocusSessionSchema, wrapFocusInput(input, 'sessionId'), 'sessionId');
}

function toTimestamp(value: Date): number | null {
  const timestamp = value.getTime();

  return Number.isFinite(timestamp) ? timestamp : null;
}

function getPositiveDelta(startedAt: Date, endedAt: Date): number {
  const start = toTimestamp(startedAt);
  const end = toTimestamp(endedAt);

  if (start === null || end === null || end <= start) {
    return 0;
  }

  return end - start;
}

export function getFocusDurationMs(session: FocusSessionTiming, now: Date = new Date()): number {
  return getPositiveDelta(session.startedAt, session.endedAt ?? now);
}

export function getActiveFocusElapsedMs(
  session: FocusSessionTiming,
  now: Date = new Date(),
): number {
  return session.endedAt === null ? getPositiveDelta(session.startedAt, now) : 0;
}

export function sumCompletedFocusDurations(sessions: readonly FocusSessionTiming[]): number {
  let total = 0;

  for (const session of sessions) {
    if (session.endedAt !== null) {
      total += getPositiveDelta(session.startedAt, session.endedAt);
    }
  }

  return total;
}

export function getTrackedTimeForTask(
  sessions: readonly FocusSessionTracked[],
  taskId: string,
): number {
  return sumCompletedFocusDurations(sessions.filter((session) => session.taskId === taskId));
}

export function getTrackedTimeByTask(
  sessions: readonly FocusSessionTracked[],
): Record<string, number> {
  const tracked: Record<string, number> = {};

  for (const session of sessions) {
    if (session.endedAt !== null) {
      tracked[session.taskId] =
        (tracked[session.taskId] ?? 0) + getPositiveDelta(session.startedAt, session.endedAt);
    }
  }

  return tracked;
}

export function formatFocusTimer(durationMs: number): string {
  const totalSeconds =
    Number.isFinite(durationMs) && durationMs > 0 ? Math.floor(durationMs / 1000) : 0;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds].map((value) => String(value).padStart(2, '0')).join(':');
}

export function formatFocusDuration(durationMs: number): string {
  const totalSeconds =
    Number.isFinite(durationMs) && durationMs > 0 ? Math.floor(durationMs / 1000) : 0;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const parts: string[] = [];

  if (hours > 0) {
    parts.push(`${hours}h`);
  }

  if (minutes > 0) {
    parts.push(`${minutes}m`);
  }

  if (seconds > 0 || parts.length === 0) {
    parts.push(`${seconds}s`);
  }

  return parts.join(' ');
}
