'use server';

import { revalidatePath } from 'next/cache';

import { runApi } from '@/lib/api';
import { DomainError, type ActionResult, type FocusSessionQuery, type Page } from '@/lib/domain';
import { validateStartFocusSessionInput, validateStopFocusSessionInput } from '@/lib/focusUtils';
import { focusModule } from '@/server/db/adapters/focus';
import type { FocusSession } from '@/server/db/schema';
import { requireUserId } from '@/server/session';

export async function startFocusSessionAction(input: unknown): Promise<ActionResult<FocusSession>> {
  return runApi(async () => {
    const userId = await requireUserId();
    const validation = validateStartFocusSessionInput(input);

    if (!validation.success) {
      throw new DomainError('VALIDATION_ERROR', 'Check the highlighted fields.', validation.errors);
    }

    const session = await focusModule.startFocusSession(userId, validation.data);
    revalidatePath('/focus');

    return session;
  }, 'Could not start focus session.');
}

export async function stopFocusSessionAction(input: unknown): Promise<ActionResult<FocusSession>> {
  return runApi(async () => {
    const userId = await requireUserId();
    const validation = validateStopFocusSessionInput(input);

    if (!validation.success) {
      throw new DomainError('VALIDATION_ERROR', 'Check the highlighted fields.', validation.errors);
    }

    const session = await focusModule.stopFocusSession(userId, validation.data.sessionId);
    revalidatePath('/focus');

    return session;
  }, 'Could not stop focus session.');
}

export async function getActiveFocusSessionAction(): Promise<ActionResult<FocusSession | null>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return focusModule.getActiveFocusSession(userId);
  }, 'Could not load active focus session.');
}

export async function listFocusSessionsAction(
  query?: FocusSessionQuery,
): Promise<ActionResult<Page<FocusSession>>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return focusModule.listFocusSessions(userId, query);
  }, 'Could not load focus sessions.');
}
