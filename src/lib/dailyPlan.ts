import type { TaskPriority } from '@/server/db/schema';

import { compareTaskPriority } from './taskUtils';

export type DailyPlanTask = {
  id: string;
  title?: string;
  dueDate: string | null;
  priority: TaskPriority;
  isComplete: boolean;
};

export function getTodayIsoDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function isTaskDueForPlan(task: Pick<DailyPlanTask, 'dueDate' | 'isComplete'>, today: string) {
  return !task.isComplete && task.dueDate !== null && task.dueDate <= today;
}

export function buildDailyPlan<T extends DailyPlanTask>(tasks: readonly T[], today: string): T[] {
  return tasks
    .filter((task) => isTaskDueForPlan(task, today))
    .sort((left, right) => {
      const priority = compareTaskPriority(left.priority, right.priority);

      if (priority !== 0) {
        return priority;
      }

      const dueDate = (left.dueDate ?? '').localeCompare(right.dueDate ?? '');

      if (dueDate !== 0) {
        return dueDate;
      }

      const title = (left.title ?? '').localeCompare(right.title ?? '');

      return title !== 0 ? title : left.id.localeCompare(right.id);
    });
}
