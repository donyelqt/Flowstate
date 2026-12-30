import { z } from 'zod';

import type { FocusSession, Goal, GoalStatus, Milestone, Task } from '@/server/db/schema';

export type DomainErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'INVALID_RELATION'
  | 'CONFLICT'
  | 'CONFIGURATION_ERROR'
  | 'DATABASE_ERROR';

export type DomainErrorShape = {
  code: DomainErrorCode;
  message: string;
  fieldErrors?: Record<string, string>;
};

export class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly fieldErrors?: Record<string, string>;

  constructor(code: DomainErrorCode, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'DomainError';
    this.code = code;

    if (fieldErrors && Object.keys(fieldErrors).length > 0) {
      this.fieldErrors = fieldErrors;
    }
  }

  toJSON(): DomainErrorShape {
    return this.fieldErrors
      ? { code: this.code, message: this.message, fieldErrors: this.fieldErrors }
      : { code: this.code, message: this.message };
  }
}

export type ActionResult<T> =
  | {
      ok: true;
      data: T;
    }
  | {
      ok: false;
      error: DomainErrorShape;
    };

export type Page<T> = {
  items: T[];
  total: number;
  limit: number;
  offset: number;
};

export type PageQuery = {
  limit?: number;
  offset?: number;
};

export type GoalQuery = PageQuery & {
  status?: GoalStatus | 'all';
};

export type TaskQuery = PageQuery & {
  goalId?: string;
  milestoneId?: string;
  isComplete?: boolean;
};

export type FocusSessionQuery = PageQuery & {
  taskId?: string;
};

export interface GoalModule {
  createGoal(userId: string, input: unknown): Promise<Goal>;
  getGoal(userId: string, goalId: string): Promise<Goal>;
  listGoals(userId: string, query?: GoalQuery): Promise<Page<Goal>>;
  updateGoal(userId: string, goalId: string, input: unknown): Promise<Goal>;
  deleteGoal(userId: string, goalId: string): Promise<void>;
}

export interface MilestoneModule {
  addMilestone(userId: string, goalId: string, input: unknown): Promise<Milestone>;
  listMilestones(userId: string, goalId: string, query?: PageQuery): Promise<Page<Milestone>>;
  setMilestoneComplete(
    userId: string,
    milestoneId: string,
    isComplete: boolean,
  ): Promise<Milestone>;
}

export interface TaskModule {
  createTask(userId: string, input: unknown): Promise<Task>;
  listTasks(userId: string, query?: TaskQuery): Promise<Page<Task>>;
  updateTask(userId: string, taskId: string, input: unknown): Promise<Task>;
  toggleTaskComplete(userId: string, taskId: string, isComplete: boolean): Promise<Task>;
}

export interface DailyPlanModule {
  buildDailyPlan(userId: string, today: string, query?: PageQuery): Promise<Page<Task>>;
}

export interface FocusModule {
  startFocusSession(userId: string, input: unknown): Promise<FocusSession>;
  stopFocusSession(userId: string, sessionId: string): Promise<FocusSession>;
  getActiveFocusSession(userId: string): Promise<FocusSession | null>;
  listFocusSessions(userId: string, query?: FocusSessionQuery): Promise<Page<FocusSession>>;
}

export type DashboardSummary = {
  totalGoals: number;
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
};

export type TrendPoint = {
  date: string;
  created: number;
  completed: number;
};

export type Trends = {
  last7: TrendPoint[];
  last30: TrendPoint[];
};

export type AnalyticsData = {
  summary: DashboardSummary;
  trends: Trends;
};

export function isDomainError(error: unknown): error is DomainError {
  return error instanceof DomainError;
}

export function toActionError(
  error: unknown,
  fallbackMessage = 'Could not complete the request. Try again.',
): DomainErrorShape {
  if (isDomainError(error)) {
    return error.toJSON();
  }

  return {
    code: 'DATABASE_ERROR',
    message: fallbackMessage,
  };
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && z.uuid().safeParse(value).success;
}
