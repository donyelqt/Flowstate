import { describe, expect, it } from 'vitest';

import {
  GOAL_DESCRIPTION_MAX_LENGTH,
  GOAL_TITLE_MAX_LENGTH,
  MILESTONE_TITLE_MAX_LENGTH,
  filterGoalsByStatus,
  isIsoDate,
  parseGoalStatusFilter,
  validateGoalInput,
  validateGoalStatus,
  validateGoalUpdate,
  validateMilestoneInput,
} from '@/lib/goalUtils';

describe('isIsoDate', () => {
  it('accepts real calendar dates and rejects malformed or impossible dates', () => {
    expect(isIsoDate('2026-12-26')).toBe(true);
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2025-02-29')).toBe(false);
    expect(isIsoDate('2026-13-01')).toBe(false);
    expect(isIsoDate('2026-1-1')).toBe(false);
    expect(isIsoDate('not-a-date')).toBe(false);
  });
});

describe('validateGoalInput', () => {
  it('trims values and converts empty optional fields to null', () => {
    const result = validateGoalInput({
      title: '  Launch Flowstate  ',
      description: '  ',
      deadline: '',
    });

    expect(result).toEqual({
      success: true,
      data: { title: 'Launch Flowstate', description: null, deadline: null },
    });
  });

  it('keeps description and deadline when present', () => {
    const result = validateGoalInput({
      title: 'Launch',
      description: '  Ship the MVP  ',
      deadline: '2026-12-31',
    });

    expect(result).toEqual({
      success: true,
      data: {
        title: 'Launch',
        description: 'Ship the MVP',
        deadline: '2026-12-31',
      },
    });
  });

  it('reports empty fields in form order and focuses title first', () => {
    const result = validateGoalInput({ title: '', description: '', deadline: '' });

    expect(result).toEqual({
      success: false,
      firstField: 'title',
      errors: { title: 'Enter a goal title.' },
    });
  });

  it('reports invalid field types, lengths, and dates', () => {
    const result = validateGoalInput({
      title: 'x'.repeat(GOAL_TITLE_MAX_LENGTH + 1),
      description: 'x'.repeat(GOAL_DESCRIPTION_MAX_LENGTH + 1),
      deadline: '2026-02-30',
    });

    expect(result.success).toBe(false);

    if (!result.success) {
      expect(result.errors.title).toBe(
        `Keep the title under ${GOAL_TITLE_MAX_LENGTH} characters.`,
      );
      expect(result.errors.description).toBe(
        `Keep the description under ${GOAL_DESCRIPTION_MAX_LENGTH} characters.`,
      );
      expect(result.errors.deadline).toBe('Enter a valid deadline.');
    }
  });

  it('handles non-object input and null optional values', () => {
    const invalid = validateGoalInput(null);
    const nullable = validateGoalInput({ title: 'Goal', description: null, deadline: null });

    expect(invalid.success).toBe(false);
    expect(nullable).toEqual({
      success: true,
      data: { title: 'Goal', description: null, deadline: null },
    });
  });

  it('ignores unknown issue paths and defaults firstField to title', () => {
    const result = validateGoalInput([]);

    expect(result).toEqual({
      success: false,
      firstField: 'title',
      errors: {},
    });
  });
});

describe('validateGoalUpdate', () => {
  it('accepts partial updates and trims provided fields', () => {
    expect(validateGoalUpdate({ status: 'completed' })).toEqual({
      success: true,
      data: { status: 'completed' },
    });
    expect(validateGoalUpdate({ title: '  New title  ', deadline: '' })).toEqual({
      success: true,
      data: { title: 'New title', deadline: null },
    });
  });

  it('reports empty updates and invalid status values', () => {
    const empty = validateGoalUpdate({});
    const invalid = validateGoalUpdate({ status: 'archived' });

    expect(empty).toEqual({
      success: false,
      firstField: 'title',
      errors: { title: 'Provide at least one field to update.' },
    });
    expect(invalid).toEqual({
      success: false,
      firstField: 'status',
      errors: { status: 'Choose active or completed.' },
    });
  });

  it('reports validation errors on provided goal fields', () => {
    const result = validateGoalUpdate({ title: ' ' });

    expect(result).toEqual({
      success: false,
      firstField: 'title',
      errors: { title: 'Enter a goal title.' },
    });
  });

  it('reports a null update input as a title error', () => {
    expect(validateGoalUpdate(null)).toEqual({
      success: false,
      firstField: 'title',
      errors: { title: 'Invalid input: expected object, received null' },
    });
  });
});

describe('validateMilestoneInput', () => {
  it('trims valid titles and reports invalid ones', () => {
    expect(validateMilestoneInput({ title: '  First draft  ' })).toEqual({
      success: true,
      data: { title: 'First draft' },
    });

    const empty = validateMilestoneInput({ title: ' ' });
    const long = validateMilestoneInput({ title: 'x'.repeat(MILESTONE_TITLE_MAX_LENGTH + 1) });

    expect(empty).toEqual({
      success: false,
      errors: { title: 'Enter a milestone title.' },
      firstField: 'title',
    });
    expect(long.success).toBe(false);
  });
});

describe('goal status helpers', () => {
  it('parses filters and validates statuses', () => {
    expect(parseGoalStatusFilter('active')).toBe('active');
    expect(parseGoalStatusFilter('completed')).toBe('completed');
    expect(parseGoalStatusFilter('archived')).toBe('all');
    expect(parseGoalStatusFilter(undefined)).toBe('all');
    expect(validateGoalStatus('active')).toBe(true);
    expect(validateGoalStatus('completed')).toBe(true);
    expect(validateGoalStatus('all')).toBe(false);
  });

  it('filters goals by status', () => {
    const goals = [
      { id: '1', status: 'active' as const },
      { id: '2', status: 'completed' as const },
    ];

    expect(filterGoalsByStatus(goals, 'all')).toEqual(goals);
    expect(filterGoalsByStatus(goals, 'active')).toEqual([goals[0]]);
    expect(filterGoalsByStatus(goals, 'completed')).toEqual([goals[1]]);
  });
});
