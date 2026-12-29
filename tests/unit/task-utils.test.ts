import { describe, expect, it } from 'vitest';

import {
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  TASK_DESCRIPTION_MAX_LENGTH,
  TASK_TITLE_MAX_LENGTH,
  compareTaskPriority,
  validateTaskForm,
  validateTaskInput,
  validateTaskUpdate,
} from '@/lib/taskUtils';

const GOAL_ID = '0b6f3d1a-2c4e-4f47-9a14-2f7d1fb1c9b1';
const MILESTONE_ID = '6e2f6c3c-1a71-4bb1-b826-4e58b4d23b8c';

describe('validateTaskInput', () => {
  it('normalizes valid task input and defaults empty optional fields', () => {
    expect(
      validateTaskInput({
        goalId: ` ${GOAL_ID} `,
        milestoneId: '',
        title: '  Draft launch note  ',
        description: '  ',
        priority: 'high',
        dueDate: '2026-12-26',
      }),
    ).toEqual({
      success: true,
      data: {
        goalId: GOAL_ID,
        milestoneId: null,
        title: 'Draft launch note',
        description: null,
        priority: 'high',
        dueDate: '2026-12-26',
      },
    });
  });

  it('keeps optional values and defaults priority to medium', () => {
    expect(
      validateTaskInput({
        goalId: GOAL_ID,
        milestoneId: MILESTONE_ID,
        title: 'Review',
        description: 'Check scope',
        dueDate: '',
      }),
    ).toEqual({
      success: true,
      data: {
        goalId: GOAL_ID,
        milestoneId: MILESTONE_ID,
        title: 'Review',
        description: 'Check scope',
        priority: 'medium',
        dueDate: null,
      },
    });
  });

  it('reports required, malformed, and length errors in field order', () => {
    const result = validateTaskInput({
      goalId: 'bad',
      milestoneId: 'bad',
      title: '',
      description: 'x'.repeat(TASK_DESCRIPTION_MAX_LENGTH + 1),
      priority: 'urgent',
      dueDate: '2026-02-30',
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.firstField).toBe('title');
      expect(result.errors).toEqual({
        title: 'Enter a task title.',
        goalId: 'Choose a valid goal.',
        milestoneId: 'Choose a valid milestone.',
        description: `Keep the description under ${TASK_DESCRIPTION_MAX_LENGTH} characters.`,
        priority: 'Choose high, medium, or low priority.',
        dueDate: 'Enter a valid due date.',
      });
    }
  });

  it('reports missing goal and overlong titles', () => {
    const missingGoal = validateTaskInput({ title: 'Task', goalId: '' });
    const longTitle = validateTaskInput({
      title: 'x'.repeat(TASK_TITLE_MAX_LENGTH + 1),
      goalId: GOAL_ID,
    });

    expect(missingGoal.success).toBe(false);
    expect(missingGoal.success ? '' : missingGoal.errors.goalId).toBe('Choose a goal.');
    expect(longTitle.success).toBe(false);
  });

  it('handles non-object input and first-issue fallback', () => {
    const invalid = validateTaskInput(null);

    expect(invalid.success).toBe(false);
    expect(invalid.success ? '' : invalid.firstField).toBe('title');
  });
});

describe('validateTaskForm', () => {
  it('delegates form values to task input validation', () => {
    expect(
      validateTaskForm({
        goalId: GOAL_ID,
        milestoneId: '',
        title: 'Ship it',
        description: '',
        priority: 'low',
        dueDate: '',
      }),
    ).toEqual({
      success: true,
      data: {
        goalId: GOAL_ID,
        milestoneId: null,
        title: 'Ship it',
        description: null,
        priority: 'low',
        dueDate: null,
      },
    });
  });
});

describe('validateTaskUpdate', () => {
  it('accepts partial updates and clears nullable fields', () => {
    expect(validateTaskUpdate({ priority: 'high' })).toEqual({
      success: true,
      data: { priority: 'high' },
    });
    expect(
      validateTaskUpdate({ milestoneId: '', description: '  ', dueDate: null }),
    ).toEqual({
      success: true,
      data: { milestoneId: null, description: null, dueDate: null },
    });
  });

  it('reports invalid update fields and empty updates', () => {
    const invalid = validateTaskUpdate({
      goalId: 'bad',
      milestoneId: 'bad',
      title: '',
      priority: 'urgent',
      dueDate: '2026-02-30',
    });

    expect(invalid.success).toBe(false);

    if (!invalid.success) {
      expect(invalid.firstField).toBe('title');
      expect(invalid.errors.goalId).toBe('Choose a valid goal.');
      expect(invalid.errors.milestoneId).toBe('Choose a valid milestone.');
      expect(invalid.errors.priority).toBe('Choose high, medium, or low priority.');
      expect(invalid.errors.dueDate).toBe('Enter a valid due date.');
    }

    expect(validateTaskUpdate({})).toEqual({
      success: false,
      firstField: 'title',
      errors: { title: 'Provide at least one field to update.' },
    });
  });

  it('reports a null update input as a title error', () => {
    expect(validateTaskUpdate(null)).toEqual({
      success: false,
      firstField: 'title',
      errors: { title: 'Invalid input: expected object, received null' },
    });
  });
});

describe('priority helpers', () => {
  it('orders high before medium before low', () => {
    const priorities = ['low', 'high', 'medium', 'high'] as const;

    expect([...priorities].sort(compareTaskPriority)).toEqual(['high', 'high', 'medium', 'low']);
    expect(PRIORITY_ORDER.high).toBeLessThan(PRIORITY_ORDER.low);
    expect(PRIORITY_LABELS).toEqual({ high: 'High', medium: 'Medium', low: 'Low' });
  });
});
