import type { Metadata } from 'next';
import Link from 'next/link';

import { EmptyState } from '@/components/EmptyState';
import { TaskList } from '@/components/TaskList';
import { toActionError, type Page } from '@/lib/domain';
import { hasNextPage, hasPreviousPage, parsePagination } from '@/lib/pagination';
import { taskModule } from '@/server/db/adapters/tasks';
import type { Task } from '@/server/db/schema';
import { requirePageUserId } from '@/server/session';

export const metadata: Metadata = {
  title: 'Tasks - Flowstate',
  description: 'Review tasks, their priorities, and due dates.',
};

type TasksPageProps = {
  searchParams: Promise<{
    goalId?: string | string[];
    isComplete?: string | string[];
    page?: string | string[];
  }>;
};

function singleValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseCompleteFilter(value: string | undefined): boolean | undefined {
  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  return undefined;
}

function tasksHref(options: { page: number; goalId?: string; isComplete?: boolean }): string {
  const params = new URLSearchParams();

  if (options.goalId) {
    params.set('goalId', options.goalId);
  }

  if (options.isComplete !== undefined) {
    params.set('isComplete', String(options.isComplete));
  }

  if (options.page > 1) {
    params.set('page', String(options.page));
  }

  const query = params.toString();
  return query ? `/tasks?${query}` : '/tasks';
}

export default async function TasksPage({ searchParams }: TasksPageProps) {
  const userId = await requirePageUserId();
  const params = await searchParams;
  const goalId = singleValue(params.goalId);
  const isComplete = parseCompleteFilter(singleValue(params.isComplete));
  const requestedPage = Number(singleValue(params.page));
  const currentPage =
    Number.isFinite(requestedPage) && requestedPage >= 1 ? Math.floor(requestedPage) : 1;
  const pagination = parsePagination({
    limit: 50,
    offset: (currentPage - 1) * 50,
  });

  let page: Page<Task>;
  try {
    page = await taskModule.listTasks(userId, {
      goalId,
      isComplete,
      limit: pagination.limit,
      offset: pagination.offset,
    });
  } catch (error) {
    const failure = toActionError(error, 'Could not load tasks. Try again.');

    return (
      <div className="page">
        <header className="page-head">
          <div>
            <h1>Tasks</h1>
          </div>
        </header>
        <div className="panel error-state" role="alert">
          <h2>Tasks could not load.</h2>
          <p>{failure.message}</p>
          <Link className="btn-primary" href="/tasks">
            Try again
          </Link>
        </div>
      </div>
    );
  }

  const headingCopy =
    isComplete === undefined
      ? `${page.total} ${page.total === 1 ? 'task' : 'tasks'} in view.`
      : `${page.total} ${isComplete ? 'completed' : 'open'} ${
          page.total === 1 ? 'task' : 'tasks'
        }.`;

  const firstItem = page.offset + 1;
  const lastItem = page.offset + page.items.length;
  const showPagination = hasNextPage(page) || hasPreviousPage(page);
  const currentPageNumber = Math.floor(page.offset / page.limit) + 1;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Tasks</h1>
          <p className="page-lede">{headingCopy}</p>
        </div>
        <div className="page-actions">
          <Link className="btn-primary" href="/tasks/new">
            New task
          </Link>
        </div>
      </header>

      <nav className="filter-tabs" aria-label="Filter tasks by status">
        <Link
          className="filter-tab"
          href="/tasks"
          aria-current={isComplete === undefined ? 'page' : undefined}
        >
          All
        </Link>
        <Link
          className="filter-tab"
          href="/tasks?isComplete=false"
          aria-current={isComplete === false ? 'page' : undefined}
        >
          Open
        </Link>
        <Link
          className="filter-tab"
          href="/tasks?isComplete=true"
          aria-current={isComplete === true ? 'page' : undefined}
        >
          Completed
        </Link>
      </nav>

      {page.items.length === 0 ? (
        page.total === 0 ? (
          <EmptyState
            title="No tasks in this view."
            description="Create a task under a goal, set a priority and due date, then check it off here."
            actionHref="/tasks/new"
            actionLabel="Create a task"
          />
        ) : (
          <section className="panel" aria-label="Task list">
            <p>This page is empty.</p>
            <Link className="btn-quiet" href={tasksHref({ page: 1, goalId, isComplete })}>
              Back to the first page
            </Link>
          </section>
        )
      ) : (
        <section className="panel" aria-label="Task list">
          <TaskList initialTasks={page.items} />
        </section>
      )}

      {showPagination ? (
        <nav className="pagination" aria-label="Tasks pages">
          {hasPreviousPage(page) ? (
            <Link
              className="btn-quiet"
              href={tasksHref({
                page: currentPageNumber - 1,
                goalId,
                isComplete,
              })}
            >
              Previous
            </Link>
          ) : null}
          <span className="pagination-status">
            {page.items.length === 0
              ? `Page ${currentPageNumber} is empty.`
              : `Showing ${firstItem}-${lastItem} of ${page.total}`}
          </span>
          {hasNextPage(page) ? (
            <Link
              className="btn-quiet"
              href={tasksHref({
                page: currentPageNumber + 1,
                goalId,
                isComplete,
              })}
            >
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
