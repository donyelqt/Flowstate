import type { GoalStatus, TaskPriority } from '@/server/db/schema';

export const DEFAULT_DEMO_RESET_INTERVAL_HOURS = 24;
export const MAX_DEMO_RESET_INTERVAL_HOURS = 24 * 365;

export type DemoMilestoneSeed = {
  title: string;
  order: number;
  isComplete: boolean;
};

export type DemoTaskSeed = {
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: string | null;
  isComplete: boolean;
  milestoneIndex: number | null;
};

export type DemoGoalSeed = {
  title: string;
  description: string | null;
  deadline: string | null;
  status: GoalStatus;
  milestones: DemoMilestoneSeed[];
  tasks: DemoTaskSeed[];
};

type DemoGoalTemplate = Omit<DemoGoalSeed, 'deadline'> & {
  deadlineOffsetDays: number;
};

type DemoTaskTemplate = Omit<DemoTaskSeed, 'dueDate'> & {
  dueDateOffsetDays: number | null;
};

const demoGoalTemplates: readonly (Omit<DemoGoalTemplate, 'tasks'> & {
  tasks: DemoTaskTemplate[];
})[] = [
  {
    title: 'Launch a personal portfolio',
    description: 'Publish three case studies and a clear contact path.',
    deadlineOffsetDays: 30,
    status: 'active',
    milestones: [
      { title: 'Choose the case studies', order: 0, isComplete: true },
      { title: 'Write and design each story', order: 1, isComplete: false },
      { title: 'Publish and share the site', order: 2, isComplete: false },
    ],
    tasks: [
      {
        title: 'Outline the portfolio case study',
        description: 'Write the problem, approach, and result for the lead project.',
        priority: 'high',
        dueDateOffsetDays: 0,
        isComplete: false,
        milestoneIndex: 1,
      },
      {
        title: 'Collect project screenshots',
        description: 'Pick three clean screens for each case study.',
        priority: 'medium',
        dueDateOffsetDays: 0,
        isComplete: false,
        milestoneIndex: 1,
      },
      {
        title: 'Draft the about page',
        description: 'Keep it short and point to the work.',
        priority: 'low',
        dueDateOffsetDays: -1,
        isComplete: false,
        milestoneIndex: 2,
      },
      {
        title: 'Choose the home page type',
        description: null,
        priority: 'low',
        dueDateOffsetDays: -4,
        isComplete: true,
        milestoneIndex: 0,
      },
    ],
  },
  {
    title: 'Build a weekly running habit',
    description: 'Run three times a week and finish a comfortable 5K.',
    deadlineOffsetDays: 60,
    status: 'active',
    milestones: [
      { title: 'Run three times in one week', order: 0, isComplete: false },
      { title: 'Finish a 5K run', order: 1, isComplete: false },
    ],
    tasks: [
      {
        title: "Plan this week's runs",
        description: 'Pick days and keep one rest day between runs.',
        priority: 'high',
        dueDateOffsetDays: 0,
        isComplete: false,
        milestoneIndex: 0,
      },
      {
        title: 'Log a ten minute stretch',
        description: null,
        priority: 'medium',
        dueDateOffsetDays: 0,
        isComplete: false,
        milestoneIndex: 0,
      },
      {
        title: 'Try a new 5K route',
        description: 'Look for a flat loop with a clear finish.',
        priority: 'low',
        dueDateOffsetDays: 3,
        isComplete: false,
        milestoneIndex: 1,
      },
      {
        title: 'Pick a 5K route',
        description: null,
        priority: 'medium',
        dueDateOffsetDays: -2,
        isComplete: true,
        milestoneIndex: 0,
      },
      {
        title: 'Stretch after easy runs',
        description: null,
        priority: 'low',
        dueDateOffsetDays: null,
        isComplete: false,
        milestoneIndex: 1,
      },
    ],
  },
  {
    title: 'Learn keyboard shortcuts',
    description: 'Use the editor without reaching for the mouse.',
    deadlineOffsetDays: -5,
    status: 'completed',
    milestones: [{ title: 'Practice daily for two weeks', order: 0, isComplete: true }],
    tasks: [
      {
        title: 'Review the top ten shortcuts',
        description: null,
        priority: 'high',
        dueDateOffsetDays: -5,
        isComplete: true,
        milestoneIndex: 0,
      },
      {
        title: 'Print the shortcut sheet',
        description: null,
        priority: 'low',
        dueDateOffsetDays: -6,
        isComplete: true,
        milestoneIndex: 0,
      },
    ],
  },
];

export function addIsoDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));

  return date.toISOString().slice(0, 10);
}

export function buildDemoDataset(now: Date = new Date()): DemoGoalSeed[] {
  const today = now.toISOString().slice(0, 10);

  return demoGoalTemplates.map((goal) => ({
    title: goal.title,
    description: goal.description,
    deadline: addIsoDays(today, goal.deadlineOffsetDays),
    status: goal.status,
    milestones: goal.milestones.map((milestone) => ({ ...milestone })),
    tasks: goal.tasks.map((task) => ({
      title: task.title,
      description: task.description,
      priority: task.priority,
      dueDate:
        task.dueDateOffsetDays === null ? null : addIsoDays(today, task.dueDateOffsetDays),
      isComplete: task.isComplete,
      milestoneIndex: task.milestoneIndex,
    })),
  }));
}

export function getDemoResetIntervalMs(rawValue: string | number | undefined): number {
  const parsed =
    typeof rawValue === 'number'
      ? rawValue
      : typeof rawValue === 'string' && rawValue.trim().length > 0
        ? Number(rawValue)
        : Number.NaN;

  const hours =
    Number.isFinite(parsed) && parsed > 0
      ? Math.min(parsed, MAX_DEMO_RESET_INTERVAL_HOURS)
      : DEFAULT_DEMO_RESET_INTERVAL_HOURS;

  return hours * 60 * 60 * 1000;
}

export function shouldResetDemoData(
  lastResetAt: Date | string | null | undefined,
  now: Date,
  intervalMs: number,
): boolean {
  if (!lastResetAt) {
    return true;
  }

  const lastReset =
    lastResetAt instanceof Date ? lastResetAt : new Date(lastResetAt);

  if (Number.isNaN(lastReset.getTime())) {
    return true;
  }

  return now.getTime() - lastReset.getTime() >= intervalMs;
}
