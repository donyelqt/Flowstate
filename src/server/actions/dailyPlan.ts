'use server';

import { runApi } from '@/lib/api';
import { getTodayIsoDate } from '@/lib/dailyPlan';
import type { ActionResult, Page, PageQuery } from '@/lib/domain';
import { dailyPlanModule } from '@/server/db/adapters/dailyPlan';
import type { Task } from '@/server/db/schema';
import { requireUserId } from '@/server/session';

export async function getDailyPlanAction(query?: PageQuery): Promise<ActionResult<Page<Task>>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return dailyPlanModule.buildDailyPlan(userId, getTodayIsoDate(), query);
  }, 'Could not load daily plan.');
}
