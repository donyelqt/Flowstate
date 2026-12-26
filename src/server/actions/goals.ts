'use server';

import { runApi } from '@/lib/api';
import type { ActionResult, GoalQuery, Page } from '@/lib/domain';
import { goalModule } from '@/server/db/adapters/goals';
import type { Goal } from '@/server/db/schema';
import { requireUserId } from '@/server/session';

export async function createGoalAction(input: unknown): Promise<ActionResult<Goal>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return goalModule.createGoal(userId, input);
  }, 'Could not create goal.');
}

export async function getGoalAction(goalId: string): Promise<ActionResult<Goal>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return goalModule.getGoal(userId, goalId);
  }, 'Could not load goal.');
}

export async function listGoalsAction(query?: GoalQuery): Promise<ActionResult<Page<Goal>>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return goalModule.listGoals(userId, query);
  }, 'Could not load goals.');
}

export async function updateGoalAction(
  goalId: string,
  input: unknown,
): Promise<ActionResult<Goal>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return goalModule.updateGoal(userId, goalId, input);
  }, 'Could not update goal.');
}

export async function deleteGoalAction(goalId: string): Promise<ActionResult<null>> {
  return runApi(async () => {
    const userId = await requireUserId();
    await goalModule.deleteGoal(userId, goalId);
    return null;
  }, 'Could not delete goal.');
}
