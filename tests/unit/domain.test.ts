import { describe, expect, it } from 'vitest';

import { DomainError, isDomainError, isUuid, toActionError } from '@/lib/domain';

describe('DomainError', () => {
  it('serializes code and message without empty field errors', () => {
    const error = new DomainError('NOT_FOUND', 'Goal not found.');

    expect(error.name).toBe('DomainError');
    expect(error.message).toBe('Goal not found.');
    expect(error.toJSON()).toEqual({ code: 'NOT_FOUND', message: 'Goal not found.' });
  });

  it('keeps field errors when present and ignores an empty map', () => {
    const withFields = new DomainError('VALIDATION_ERROR', 'Check the form.', {
      title: 'Enter a title.',
    });
    const emptyFields = new DomainError('VALIDATION_ERROR', 'Check the form.', {});

    expect(withFields.toJSON()).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Check the form.',
      fieldErrors: { title: 'Enter a title.' },
    });
    expect(emptyFields.fieldErrors).toBeUndefined();
    expect(emptyFields.toJSON()).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Check the form.',
    });
  });
});

describe('isDomainError', () => {
  it('recognizes DomainError instances only', () => {
    expect(isDomainError(new DomainError('CONFLICT', 'Duplicate.'))).toBe(true);
    expect(isDomainError(new Error('plain'))).toBe(false);
    expect(isDomainError(null)).toBe(false);
  });
});

describe('toActionError', () => {
  it('returns DomainError details and falls back for unknown errors', () => {
    const known = new DomainError('INVALID_RELATION', 'Choose another milestone.', {
      milestoneId: 'Milestone does not belong to this goal.',
    });

    expect(toActionError(known)).toEqual(known.toJSON());
    expect(toActionError(new Error('connection reset'))).toEqual({
      code: 'DATABASE_ERROR',
      message: 'Could not complete the request. Try again.',
    });
    expect(toActionError('bad', 'Try later.')).toEqual({
      code: 'DATABASE_ERROR',
      message: 'Try later.',
    });
  });
});

describe('isUuid', () => {
  it('accepts valid UUIDs and rejects other values', () => {
    expect(isUuid('0b6f3d1a-2c4e-4f47-9a14-2f7d1fb1c9b1')).toBe(true);
    expect(isUuid('not-a-uuid')).toBe(false);
    expect(isUuid(123)).toBe(false);
  });
});
