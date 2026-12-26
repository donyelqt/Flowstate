import type { DashboardSummary } from './domain';

export type DashboardInput = {
  totalGoals: number;
  tasks: readonly { isComplete: boolean }[];
};

export function computeCompletionRate(completedTasks: number, totalTasks: number): number {
  if (totalTasks <= 0) {
    return 0;
  }

  const completed = Math.min(Math.max(completedTasks, 0), totalTasks);

  return completed / totalTasks;
}

export function computeDashboardSummary({ totalGoals, tasks }: DashboardInput): DashboardSummary {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((task) => task.isComplete).length;

  return {
    totalGoals,
    totalTasks,
    completedTasks,
    completionRate: computeCompletionRate(completedTasks, totalTasks),
  };
}

export function formatCompletionRate(rate: number): string {
  return `${Math.round(Math.min(Math.max(rate, 0), 1) * 100)}%`;
}
