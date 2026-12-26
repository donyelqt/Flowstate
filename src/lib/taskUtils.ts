import { z } from 'zod';

import type { TaskPriority } from '@/server/db/schema';

import { isUuid } from './domain';
import { isIsoDate, type FieldErrors, type ValidationResult } from './goalUtils';

export const TASK_TITLE_MAX_LENGTH = 160;
export const TASK_DESCRIPTION_MAX_LENGTH = 1000;

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const PRIORITY_ORDER: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export type TaskField = 'title' | 'description' | 'goalId' | 'milestoneId' | 'priority' | 'dueDate';

export type TaskInputData = {
  goalId: string;
  milestoneId: string | null;
  title: string;
  description: string | null;
  priority: TaskPriority;
  dueDate: string | null;
};

export type TaskUpdateData = {
  goalId?: string;
  milestoneId?: string | null;
  title?: string;
  description?: string | null;
  priority?: TaskPriority;
  dueDate?: string | null;
};

export type TaskFormValues = {
  goalId: string;
  milestoneId: string;
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string;
};

const TASK_FIELDS: readonly TaskField[] = [
  'title',
  'goalId',
  'milestoneId',
  'description',
  'priority',
  'dueDate',
];

const goalIdSchema = z
  .string()
  .trim()
  .min(1, 'Choose a goal.')
  .refine(isUuid, 'Choose a valid goal.');

const milestoneIdSchema = z
  .string()
  .trim()
  .nullish()
  .transform((value) => (value && value.length > 0 ? value : null))
  .refine((value) => value === null || isUuid(value), 'Choose a valid milestone.');

const titleSchema = z
  .string()
  .trim()
  .min(1, 'Enter a task title.')
  .max(TASK_TITLE_MAX_LENGTH, `Keep the title under ${TASK_TITLE_MAX_LENGTH} characters.`);

const descriptionSchema = z
  .string()
  .trim()
  .max(
    TASK_DESCRIPTION_MAX_LENGTH,
    `Keep the description under ${TASK_DESCRIPTION_MAX_LENGTH} characters.`,
  )
  .nullish()
  .transform((value) => (value && value.length > 0 ? value : null));

const prioritySchema = z
  .enum(['low', 'medium', 'high'], { error: 'Choose high, medium, or low priority.' })
  .nullish()
  .transform((value) => value ?? 'medium');

const dueDateSchema = z
  .string()
  .trim()
  .nullish()
  .refine((value) => !value || isIsoDate(value), 'Enter a valid due date.')
  .transform((value) => (value ? value : null));

const taskInputSchema = z.object({
  goalId: goalIdSchema,
  milestoneId: milestoneIdSchema,
  title: titleSchema,
  description: descriptionSchema,
  priority: prioritySchema,
  dueDate: dueDateSchema,
});

const taskUpdateSchema = z
  .object({
    goalId: goalIdSchema.optional(),
    milestoneId: milestoneIdSchema.optional(),
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    priority: prioritySchema.optional(),
    dueDate: dueDateSchema.optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update.',
  });

function isTaskField(value: PropertyKey | undefined): value is TaskField {
  return (
    value === 'title' ||
    value === 'description' ||
    value === 'goalId' ||
    value === 'milestoneId' ||
    value === 'priority' ||
    value === 'dueDate'
  );
}

export function validateTaskInput(input: unknown): ValidationResult<TaskInputData, TaskField> {
  const result = taskInputSchema.safeParse(input);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: FieldErrors<TaskField> = {};

  for (const issue of result.error.issues) {
    const field = issue.path[0];

    if (isTaskField(field) && !errors[field]) {
      errors[field] = issue.message;
    }
  }

  const firstField = TASK_FIELDS.find((field) => errors[field]) ?? 'title';

  return { success: false, errors, firstField };
}

export function validateTaskForm(
  values: TaskFormValues,
): ValidationResult<TaskInputData, TaskField> {
  return validateTaskInput(values);
}

export function validateTaskUpdate(
  input: unknown,
): ValidationResult<TaskUpdateData, TaskField> {
  const result = taskUpdateSchema.safeParse(input);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: FieldErrors<TaskField> = {};

  for (const issue of result.error.issues) {
    const field = issue.path[0];

    if (isTaskField(field) && !errors[field]) {
      errors[field] = issue.message;
    } else if (!isTaskField(field) && !errors.title) {
      errors.title = issue.message;
    }
  }

  const firstField = TASK_FIELDS.find((field) => errors[field]) ?? 'title';

  return { success: false, errors, firstField };
}

export function compareTaskPriority(left: TaskPriority, right: TaskPriority): number {
  return PRIORITY_ORDER[left] - PRIORITY_ORDER[right];
}
