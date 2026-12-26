import { z } from 'zod';

import type { GoalStatus } from '@/server/db/schema';

export const GOAL_TITLE_MAX_LENGTH = 120;
export const GOAL_DESCRIPTION_MAX_LENGTH = 1000;
export const MILESTONE_TITLE_MAX_LENGTH = 120;

export type GoalField = 'title' | 'description' | 'deadline';
export type GoalFormValues = {
  title: string;
  description: string;
  deadline: string;
};
export type GoalInputData = {
  title: string;
  description: string | null;
  deadline: string | null;
};
export type GoalUpdateField = GoalField | 'status';
export type GoalUpdateData = {
  title?: string;
  description?: string | null;
  deadline?: string | null;
  status?: GoalStatus;
};
export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;
export type ValidationResult<Data, Field extends string> =
  | { success: true; data: Data }
  | { success: false; errors: FieldErrors<Field>; firstField: Field };

export type GoalStatusFilter = GoalStatus | 'all';
export type MilestoneField = 'title';
export type MilestoneFormValues = { title: string };

const GOAL_FIELDS: readonly GoalField[] = ['title', 'description', 'deadline'];
const GOAL_UPDATE_FIELDS: readonly GoalUpdateField[] = [
  'title',
  'description',
  'deadline',
  'status',
];

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const titleSchema = z
  .string()
  .trim()
  .min(1, 'Enter a goal title.')
  .max(GOAL_TITLE_MAX_LENGTH, `Keep the title under ${GOAL_TITLE_MAX_LENGTH} characters.`);

const descriptionSchema = z
  .string()
  .trim()
  .max(
    GOAL_DESCRIPTION_MAX_LENGTH,
    `Keep the description under ${GOAL_DESCRIPTION_MAX_LENGTH} characters.`,
  )
  .nullish()
  .transform((value) => (value && value.length > 0 ? value : null));

const deadlineSchema = z
  .string()
  .trim()
  .nullish()
  .refine((value) => !value || isIsoDate(value), 'Enter a valid deadline.')
  .transform((value) => (value ? value : null));

const goalInputSchema = z.object({
  title: titleSchema,
  description: descriptionSchema,
  deadline: deadlineSchema,
});

const goalUpdateSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    deadline: deadlineSchema.optional(),
    status: z.enum(['active', 'completed'], { error: 'Choose active or completed.' }).optional(),
  })
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'Provide at least one field to update.',
  });

const milestoneInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Enter a milestone title.')
    .max(
      MILESTONE_TITLE_MAX_LENGTH,
      `Keep the milestone under ${MILESTONE_TITLE_MAX_LENGTH} characters.`,
    ),
});

function getGoalField(path: PropertyKey | undefined): GoalField | null {
  if (path === 'title' || path === 'description' || path === 'deadline') {
    return path;
  }

  return null;
}

function getGoalUpdateField(path: PropertyKey | undefined): GoalUpdateField | null {
  if (path === 'status') {
    return path;
  }

  return getGoalField(path);
}

export function validateGoalInput(input: unknown): ValidationResult<GoalInputData, GoalField> {
  const result = goalInputSchema.safeParse(input);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: FieldErrors<GoalField> = {};

  for (const issue of result.error.issues) {
    const field = getGoalField(issue.path[0]);

    if (field && !errors[field]) {
      errors[field] = issue.message;
    }
  }

  const firstField = GOAL_FIELDS.find((field) => errors[field]) ?? 'title';

  return { success: false, errors, firstField };
}

export function validateGoalForm(
  values: GoalFormValues,
): ValidationResult<GoalInputData, GoalField> {
  return validateGoalInput(values);
}

export function validateGoalUpdate(
  input: unknown,
): ValidationResult<GoalUpdateData, GoalUpdateField> {
  const result = goalUpdateSchema.safeParse(input);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const errors: FieldErrors<GoalUpdateField> = {};

  for (const issue of result.error.issues) {
    const field = getGoalUpdateField(issue.path[0]);

    if (field && !errors[field]) {
      errors[field] = issue.message;
    } else if (!field && !errors.title) {
      errors.title = issue.message;
    }
  }

  const firstField = GOAL_UPDATE_FIELDS.find((field) => errors[field]) ?? 'title';

  return { success: false, errors, firstField };
}

export function validateMilestoneInput(
  input: unknown,
): ValidationResult<{ title: string }, MilestoneField> {
  const result = milestoneInputSchema.safeParse(input);

  if (result.success) {
    return { success: true, data: result.data };
  }

  const message = result.error.issues[0]?.message ?? 'Enter a milestone title.';

  return { success: false, errors: { title: message }, firstField: 'title' };
}

export function validateMilestoneForm(
  values: MilestoneFormValues,
): ValidationResult<{ title: string }, MilestoneField> {
  return validateMilestoneInput(values);
}

export function parseGoalStatusFilter(value: unknown): GoalStatusFilter {
  if (value === 'active' || value === 'completed') {
    return value;
  }

  return 'all';
}

export function validateGoalStatus(value: unknown): value is GoalStatus {
  return value === 'active' || value === 'completed';
}

export function filterGoalsByStatus<T extends { status: GoalStatus }>(
  goals: T[],
  status: GoalStatusFilter,
): T[] {
  if (status === 'all') {
    return goals;
  }

  return goals.filter((goal) => goal.status === status);
}
