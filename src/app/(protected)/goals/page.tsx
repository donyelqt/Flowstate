import type { Metadata } from 'next';
import Link from 'next/link';

import { EmptyState } from '@/components/EmptyState';
import { toActionError, type Page } from '@/lib/domain';
import type { Goal } from '@/server/db/schema';
import {
  parseGoalStatusFilter,
  type GoalStatusFilter,
} from '@/lib/goalUtils';
import { DEFAULT_LIMIT, hasNextPage, hasPreviousPage, parsePagination } from '@/lib/pagination';
import { goalModule } from '@/server/db/adapters/goals';
import { requirePageUserId } from '@/server/session';

export const metadata: Metadata = {
  title: 'Goals - Flowstate',
  description: 'Review active and completed goals.',
};

type GoalsPageProps = {
  searchParams: Promise<{
    status?: string | string[];
    limit?: string | string[];
    offset?: string | string[];
  }>;
};

const STATUS_FILTERS: readonly { value: GoalStatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
];

function singleValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function goalsHref(status: GoalStatusFilter, offset: number, limit: number): string {
  const params = new URLSearchParams();

  if (status !== 'all') {
    params.set('status', status);
  }

  if (offset > 0) {
    params.set('offset', String(offset));
  }

  if (limit !== DEFAULT_LIMIT) {
    params.set('limit', String(limit));
  }

  const query = params.toString();

  return query ? `/goals?${query}` : '/goals';
}

function emptyCopy(status: GoalStatusFilter): { title: string; description: string } {
  if (status === 'active') {
    return {
      title: 'No active goals.',
      description: 'Create a goal to start planning milestones and tasks.',
    };
  }

  if (status === 'completed') {
    return {
      title: 'No completed goals yet.',
      description: 'Finished goals collect here once you mark them complete.',
    };
  }

  return {
    title: 'No goals yet.',
    description: 'Set an outcome and a deadline to turn it into milestones and tasks.',
  };
}

export default async function GoalsPage({ searchParams }: GoalsPageProps) {
  const userId = await requirePageUserId();
  const params = await searchParams;
  const status = parseGoalStatusFilter(singleValue(params.status));
  const pagination = parsePagination({
    limit: singleValue(params.limit),
    offset: singleValue(params.offset),
  });

  let page: Page<Goal>;
  try {
    page = await goalModule.listGoals(userId, {
      status,
      limit: pagination.limit,
      offset: pagination.offset,
    });
  } catch (error) {
    const failure = toActionError(error, 'Could not load goals. Try again.');

    return (
      <div className="container page">
        <header className="page-head">
          <div>
            <p className="eyebrow">Plan</p>
            <h1>Goals</h1>
          </div>
        </header>
        <div className="panel error-state" role="alert">
          <h2>Goals could not load.</h2>
          <p>{failure.message}</p>
          <Link className="btn-primary" href="/goals">
            Try again
          </Link>
        </div>
      </div>
    );
  }

  const copy = emptyCopy(status);

  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Plan</p>
          <h1>Goals</h1>
          <p className="page-lede">
            {page.total} {page.total === 1 ? 'goal' : 'goals'} in this view.
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn-primary" href="/goals/new">
            New goal
          </Link>
        </div>
      </header>

      <nav className="filter-tabs" aria-label="Filter goals by status">
        {STATUS_FILTERS.map(({ value, label }) => (
          <Link
            key={value}
            className="filter-tab"
            href={goalsHref(value, 0, pagination.limit)}
            aria-current={status === value ? 'page' : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>

      {page.items.length === 0 ? (
        <EmptyState
          title={copy.title}
          description={copy.description}
          actionHref="/goals/new"
          actionLabel="Create a goal"
        />
      ) : (
        <ul className="goal-list">
          {page.items.map((goal) => (
            <li className="goal-card" key={goal.id}>
              <div className="goal-card-head">
                <h2>
                  <Link href={`/goals/${goal.id}`}>{goal.title}</Link>
                </h2>
                <span className={`status-tag status-${goal.status}`}>{goal.status}</span>
              </div>
              {goal.description ? <p className="goal-description">{goal.description}</p> : null}
              <p className="goal-meta">
                {goal.deadline ? `Deadline ${goal.deadline}` : 'No deadline'}
              </p>
            </li>
          ))}
        </ul>
      )}

      {hasPreviousPage({ offset: page.offset }) || hasNextPage(page) ? (
        <nav className="pagination" aria-label="Goals pages">
          {hasPreviousPage({ offset: page.offset }) ? (
            <Link
              className="btn-quiet"
              href={goalsHref(
                status,
                Math.max(0, page.offset - page.limit),
                page.limit,
              )}
            >
              Previous
            </Link>
          ) : null}
          <span className="pagination-status">
            Showing {page.offset + 1}-{page.offset + page.items.length} of {page.total}
          </span>
          {hasNextPage(page) ? (
            <Link
              className="btn-quiet"
              href={goalsHref(status, page.offset + page.limit, page.limit)}
            >
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
