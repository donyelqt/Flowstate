'use server';

import { runApi } from '@/lib/api';
import { getTodayIsoDate } from '@/lib/dailyPlan';
import type { ActionResult, DashboardSummary, Trends } from '@/lib/domain';
import { analyticsModule } from '@/server/db/adapters/analytics';
import { requireUserId } from '@/server/session';

export async function getDashboardAction(): Promise<ActionResult<DashboardSummary>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return analyticsModule.computeDashboard(userId);
  }, 'Could not load dashboard.');
}

export async function getTrendsAction(): Promise<ActionResult<Trends>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return analyticsModule.computeTrends(userId, getTodayIsoDate());
  }, 'Could not load trends.');
}
