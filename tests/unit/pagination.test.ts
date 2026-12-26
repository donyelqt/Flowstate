import { describe, expect, it } from 'vitest';

import {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  hasNextPage,
  hasPreviousPage,
  parsePagination,
} from '@/lib/pagination';

describe('parsePagination', () => {
  it('uses defaults when values are absent or invalid', () => {
    expect(parsePagination()).toEqual({ limit: DEFAULT_LIMIT, offset: 0 });
    expect(parsePagination({ limit: '', offset: 'abc' })).toEqual({
      limit: DEFAULT_LIMIT,
      offset: 0,
    });
    expect(parsePagination({ limit: Number.NaN, offset: Number.POSITIVE_INFINITY })).toEqual({
      limit: DEFAULT_LIMIT,
      offset: 0,
    });
  });

  it('accepts numeric strings, numbers, and truncates decimals', () => {
    expect(parsePagination({ limit: '25', offset: '10' })).toEqual({ limit: 25, offset: 10 });
    expect(parsePagination({ limit: 12.9, offset: 4.2 })).toEqual({ limit: 12, offset: 4 });
  });

  it('defaults non-positive limits and clamps large limits', () => {
    expect(parsePagination({ limit: 0 })).toEqual({ limit: DEFAULT_LIMIT, offset: 0 });
    expect(parsePagination({ limit: -5 })).toEqual({ limit: DEFAULT_LIMIT, offset: 0 });
    expect(parsePagination({ limit: 500 })).toEqual({ limit: MAX_LIMIT, offset: 0 });
    expect(parsePagination({ limit: '100' })).toEqual({ limit: MAX_LIMIT, offset: 0 });
  });

  it('clamps negative offsets to zero', () => {
    expect(parsePagination({ offset: -10 })).toEqual({ limit: DEFAULT_LIMIT, offset: 0 });
  });
});

describe('page navigation helpers', () => {
  it('reports next and previous availability', () => {
    expect(hasPreviousPage({ offset: 0 })).toBe(false);
    expect(hasPreviousPage({ offset: 20 })).toBe(true);
    expect(hasNextPage({ items: [1, 2], total: 5, offset: 0 })).toBe(true);
    expect(hasNextPage({ items: [1, 2], total: 4, offset: 2 })).toBe(false);
  });
});
