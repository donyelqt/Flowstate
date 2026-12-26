'use server';

import { runApi } from '@/lib/api';
import type { ActionResult, Page, PageQuery } from '@/lib/domain';
import { milestoneModule } from '@/server/db/adapters/milestones';
import type { Milestone } from '@/server/db/schema';
import { requireUserId } from '@/server/session';

export async function addMilestoneAction(
  goalId: string,
  input: unknown,
): Promise<ActionResult<Milestone>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return milestoneModule.addMilestone(userId, goalId, input);
  }, 'Could not add milestone.');
}

export async function listMilestonesAction(
  goalId: string,
  query?: PageQuery,
): Promise<ActionResult<Page<Milestone>>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return milestoneModule.listMilestones(userId, goalId, query);
  }, 'Could not load milestones.');
}

export async function setMilestoneCompleteAction(
  milestoneId: string,
  isComplete: boolean,
): Promise<ActionResult<Milestone>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return milestoneModule.setMilestoneComplete(userId, milestoneId, isComplete);
  }, 'Could not update milestone.');
}
