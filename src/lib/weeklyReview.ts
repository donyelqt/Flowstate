import type { FocusSession, Goal, GoalStatus, Task, TaskPriority } from '@/server/db/schema';

import { computeCompletionRate } from './analytics';
import { isIsoDate } from './goalUtils';
import { PRIORITY_ORDER } from './taskUtils';

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export type WeekRange = {
  start: string;
  end: string;
};

export type WeeklyReviewGoal = Pick<Goal, 'id' | 'title' | 'status'>;
export type WeeklyReviewTask = Pick<
  Task,
  'id' | 'goalId' | 'title' | 'priority' | 'dueDate' | 'isComplete'
>;
export type WeeklyReviewFocusSession = Pick<FocusSession, 'taskId' | 'startedAt' | 'endedAt'>;

export type WeeklyReviewGoalRow = {
  goalId: string;
  title: string;
  status: GoalStatus;
  focusMs: number;
  focusSessions: number;
  dueTasks: number;
  completedDueTasks: number;
  totalTasks: number;
  completedTasks: number;
};

export type WeeklyReviewOpenTask = {
  id: string;
  goalId: string;
  goalTitle: string;
  title: string;
  dueDate: string;
  priority: TaskPriority;
};

export type WeeklyReview = {
  weekStart: string;
  weekEnd: string;
  weekLabel: string;
  focusMs: number;
  focusSessions: number;
  dueTasks: number;
  completedDueTasks: number;
  completionRate: number;
  openDueTasks: WeeklyReviewOpenTask[];
  goals: WeeklyReviewGoalRow[];
};

export type WeeklyReviewInput = {
  weekStart: string;
  goals: readonly WeeklyReviewGoal[];
  tasks: readonly WeeklyReviewTask[];
  focusSessions: readonly WeeklyReviewFocusSession[];
};

function parseDateKey(value: string): Date {
  if (!isIsoDate(value)) {
    throw new RangeError('Invalid ISO date.');
  }

  return new Date(`${value}T00:00:00.000Z`);
}

function toDateKey(value: Date | string): string | null {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date.toISOString().slice(0, 10);
}

function toMonthDay(date: Date): string {
  return `${MONTH_LABELS[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

function getSessionDurationMs(session: WeeklyReviewFocusSession): number {
  if (!session.endedAt) {
    return 0;
  }

  const start = new Date(session.startedAt).getTime();
  const end = new Date(session.endedAt).getTime();

  return Number.isFinite(start) && Number.isFinite(end) && end > start ? end - start : 0;
}

export function getWeekRange(dateKey: string): WeekRange {
  const date = parseDateKey(dateKey);
  const dayOffset = (date.getUTCDay() + 6) % 7;
  const start = new Date(date.getTime() - dayOffset * DAY_MS);
  const end = new Date(start.getTime() + 6 * DAY_MS);

  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

export function shiftWeek(weekStart: string, weeks: number): string {
  const start = parseDateKey(getWeekRange(weekStart).start);

  return new Date(start.getTime() + weeks * 7 * DAY_MS).toISOString().slice(0, 10);
}

export function resolveWeekStart(value: string | undefined, today: string): string {
  return value && isIsoDate(value) ? getWeekRange(value).start : getWeekRange(today).start;
}

export function formatWeekRange(startKey: string, endKey: string): string {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();

  if (startYear === endYear) {
    return `${toMonthDay(start)} - ${toMonthDay(end)}, ${startYear}`;
  }

  return `${toMonthDay(start)}, ${startYear} - ${toMonthDay(end)}, ${endYear}`;
}

export function computeWeeklyReview(input: WeeklyReviewInput): WeeklyReview {
  const range = getWeekRange(input.weekStart);
  const goalsById = new Map(input.goals.map((goal) => [goal.id, goal]));
  const tasksById = new Map(input.tasks.map((task) => [task.id, task]));
  const taskTotals = new Map<string, { total: number; completed: number }>();
  const goalDue = new Map<string, { due: number; completed: number }>();
  const goalFocus = new Map<string, { ms: number; sessions: number }>();
  const openDueTasks: WeeklyReviewOpenTask[] = [];
  let dueTasks = 0;
  let completedDueTasks = 0;

  for (const task of input.tasks) {
    const totals = taskTotals.get(task.goalId) ?? { total: 0, completed: 0 };
    totals.total += 1;

    if (task.isComplete) {
      totals.completed += 1;
    }

    taskTotals.set(task.goalId, totals);

    if (task.dueDate !== null && task.dueDate >= range.start && task.dueDate <= range.end) {
      dueTasks += 1;

      const due = goalDue.get(task.goalId) ?? { due: 0, completed: 0 };
      due.due += 1;

      if (task.isComplete) {
        completedDueTasks += 1;
        due.completed += 1;
      }

      goalDue.set(task.goalId, due);
    }

    if (!task.isComplete && task.dueDate !== null && task.dueDate <= range.end) {
      openDueTasks.push({
        id: task.id,
        goalId: task.goalId,
        goalTitle: goalsById.get(task.goalId)?.title ?? 'Unlinked goal',
        title: task.title,
        dueDate: task.dueDate,
        priority: task.priority,
      });
    }
  }

  let focusMs = 0;
  let focusSessions = 0;

  for (const session of input.focusSessions) {
    if (!session.endedAt) {
      continue;
    }

    const startedOn = toDateKey(session.startedAt);

    if (!startedOn || startedOn < range.start || startedOn > range.end) {
      continue;
    }

    const duration = getSessionDurationMs(session);
    focusMs += duration;
    focusSessions += 1;

    const task = tasksById.get(session.taskId);

    if (!task) {
      continue;
    }

    const goalStats = goalFocus.get(task.goalId) ?? { ms: 0, sessions: 0 };
    goalStats.ms += duration;
    goalStats.sessions += 1;
    goalFocus.set(task.goalId, goalStats);
  }

  const goals: WeeklyReviewGoalRow[] = [];

  for (const goal of input.goals) {
    const due = goalDue.get(goal.id);
    const focus = goalFocus.get(goal.id);

    if ((!due || due.due === 0) && (!focus || focus.ms === 0)) {
      continue;
    }

    const totals = taskTotals.get(goal.id) ?? { total: 0, completed: 0 };

    goals.push({
      goalId: goal.id,
      title: goal.title,
      status: goal.status,
      focusMs: focus?.ms ?? 0,
      focusSessions: focus?.sessions ?? 0,
      dueTasks: due?.due ?? 0,
      completedDueTasks: due?.completed ?? 0,
      totalTasks: totals.total,
      completedTasks: totals.completed,
    });
  }

  goals.sort((left, right) => {
    if (right.focusMs !== left.focusMs) {
      return right.focusMs - left.focusMs;
    }

    if (right.dueTasks !== left.dueTasks) {
      return right.dueTasks - left.dueTasks;
    }

    return left.title.localeCompare(right.title) || left.goalId.localeCompare(right.goalId);
  });

  openDueTasks.sort((left, right) => {
    const dueDate = left.dueDate.localeCompare(right.dueDate);

    if (dueDate !== 0) {
      return dueDate;
    }

    const priority = PRIORITY_ORDER[left.priority] - PRIORITY_ORDER[right.priority];

    if (priority !== 0) {
      return priority;
    }

    return left.title.localeCompare(right.title) || left.id.localeCompare(right.id);
  });

  return {
    weekStart: range.start,
    weekEnd: range.end,
    weekLabel: formatWeekRange(range.start, range.end),
    focusMs,
    focusSessions,
    dueTasks,
    completedDueTasks,
    completionRate: computeCompletionRate(completedDueTasks, dueTasks),
    openDueTasks,
    goals,
  };
}
