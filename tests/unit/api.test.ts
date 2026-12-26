import { describe, expect, it } from 'vitest';

import {
  DEFAULT_API_ERROR_MESSAGE,
  getApiErrorMessage,
  runApi,
} from '@/lib/api';
import { DomainError } from '@/lib/domain';

describe('runApi', () => {
  it('returns data when the operation succeeds', async () => {
    await expect(runApi(async () => 42)).resolves.toEqual({ ok: true, data: 42 });
  });

  it('maps domain errors and unknown failures into result errors', async () => {
    await expect(
      runApi(async () => {
        throw new DomainError('NOT_FOUND', 'Goal not found.');
      }),
    ).resolves.toEqual({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Goal not found.' },
    });

    await expect(
      runApi(async () => {
        throw new Error('connection reset');
      }, 'Could not load goals.'),
    ).resolves.toEqual({
      ok: false,
      error: { code: 'DATABASE_ERROR', message: 'Could not load goals.' },
    });
  });
});

describe('getApiErrorMessage', () => {
  it('returns a trimmed error message and falls back when missing', () => {
    expect(getApiErrorMessage({ message: '  Could not load tasks.  ' })).toBe(
      'Could not load tasks.',
    );
    expect(getApiErrorMessage({ message: '   ' }, 'Try again.')).toBe('Try again.');
    expect(getApiErrorMessage(undefined)).toBe(DEFAULT_API_ERROR_MESSAGE);
  });
});
