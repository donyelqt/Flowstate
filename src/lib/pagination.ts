import type { Page } from './domain';

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

export type Pagination = {
  limit: number;
  offset: number;
};

function parseInteger(value: unknown, fallback: number): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Math.trunc(value) : fallback;
  }

  if (typeof value !== 'string' || value.trim() === '') {
    return fallback;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? Math.trunc(parsed) : fallback;
}

export function parsePagination(
  input: { limit?: unknown; offset?: unknown } = {},
): Pagination {
  const rawLimit = parseInteger(input.limit, DEFAULT_LIMIT);
  const rawOffset = parseInteger(input.offset, 0);
  const limit = rawLimit <= 0 ? DEFAULT_LIMIT : Math.min(rawLimit, MAX_LIMIT);
  const offset = rawOffset < 0 ? 0 : rawOffset;

  return { limit, offset };
}

export function hasNextPage(page: Pick<Page<unknown>, 'items' | 'total' | 'offset'>): boolean {
  return page.offset + page.items.length < page.total;
}

export function hasPreviousPage(page: Pick<Page<unknown>, 'offset'>): boolean {
  return page.offset > 0;
}
