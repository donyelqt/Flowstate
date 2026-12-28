import type { Metadata } from 'next';
import Link from 'next/link';

import { GoalStatusControl } from '@/components/GoalStatusControl';
import { MilestoneList } from '@/components/MilestoneList';
import { TaskList } from '@/components/TaskList';
import { toActionError, type Page } from '@/lib/domain';
import { MAX_LIMIT, hasNextPage, hasPreviousPage } from '@/lib/pagination';
import type { Goal, Milestone, Task } from '@/server/db/schema';

import { goalModule } from '@/server/db/adapters/goals';
import { milestoneModule } from '@/server/db/adapters/milestones';
import { taskModule } from '@/server/db/adapters/tasks';
import { requirePageUserId } from '@/server/session';

export const metadata: Metadata = {
  title: 'Goal - Flowstate',
  description: 'Track a goal with its milestones and tasks.',
};

type GoalDetailSearchParams = {
  tasksPage?: string | string[];
  milestonesPage?: string | string[];
};

type GoalDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<GoalDetailSearchParams>;
};

function singlePage(value: string | string[] | undefined): number {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
}

function goalHref(options: { id: string; tasksPage?: number; milestonesPage?: number }): string {
  const params = new URLSearchParams();

  if (options.tasksPage && options.tasksPage > 1) {
    params.set('tasksPage', String(options.tasksPage));
  }

  if (options.milestonesPage && options.milestonesPage > 1) {
    params.set('milestonesPage', String(options.milestonesPage));
  }

  const query = params.toString();
  return query ? `/goals/${options.id}?${query}` : `/goals/${options.id}`;
}

export default async function GoalDetailPage({ params, searchParams }: GoalDetailPageProps) {
  const userId = await requirePageUserId();
  const { id } = await params;
  const search = await (searchParams ?? Promise.resolve<GoalDetailSearchParams>({}));
  const tasksPage = singlePage(search.tasksPage);
  const milestonesPage = singlePage(search.milestonesPage);

  let goal: Goal;
  let milestonePage: Page<Milestone>;
  let taskPage: Page<Task>;

  try {
    goal = await goalModule.getGoal(userId, id);
    [milestonePage, taskPage] = await Promise.all([
      milestoneModule.listMilestones(userId, id, {
        limit: MAX_LIMIT,
        ...(milestonesPage > 1 ? { offset: (milestonesPage - 1) * MAX_LIMIT } : {}),
      }),
      taskModule.listTasks(userId, {
        goalId: id,
        limit: MAX_LIMIT,
        ...(tasksPage > 1 ? { offset: (tasksPage - 1) * MAX_LIMIT } : {}),
      }),
    ]);
  } catch (error) {
    const failure = toActionError(error, 'Could not load this goal. Try again.');

    return (
      <div className="page">
        <header className="page-head">
          <div>
            <h1>Goal unavailable</h1>
          </div>
          <div className="page-actions">
            <Link className="btn-quiet" href="/goals">
              Back to goals
            </Link>
          </div>
        </header>
        <div className="panel error-state" role="alert">
          <h2>This goal could not load.</h2>
          <p>{failure.message}</p>
          <Link className="btn-primary" href="/goals">
            View all goals
          </Link>
        </div>
      </div>
    );
  }

  const milestonesStatus =
    milestonePage.items.length === 0
      ? `Page ${milestonesPage} is empty.`
      : `Showing ${milestonePage.offset + 1}-${milestonePage.offset + milestonePage.items.length} of ${milestonePage.total}`;

  const tasksStatus =
    taskPage.items.length === 0
      ? `Page ${tasksPage} is empty.`
      : `Showing ${taskPage.offset + 1}-${taskPage.offset + taskPage.items.length} of ${taskPage.total}`;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{goal.title}</h1>
          <p className="page-lede">{goal.description ?? 'No description yet.'}</p>
          <p className="goal-meta">
            <span className={`status-tag status-${goal.status}`}>{goal.status}</span>{' '}
            {goal.deadline ? `Deadline ${goal.deadline}` : 'No deadline'}
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn-primary" href={`/tasks/new?goalId=${goal.id}`}>
            Add task
          </Link>
          <GoalStatusControl goalId={goal.id} status={goal.status} />
          <Link className="btn-quiet" href="/goals">
            All goals
          </Link>
        </div>
      </header>

      <div className="detail-grid">
        <section className="panel" aria-labelledby="milestones-title">
          <h2 id="milestones-title">Milestones</h2>
          {milestonePage.items.length === 0 ? (
            milestonePage.total === 0 ? (
              <MilestoneList goalId={goal.id} initialMilestones={[]} />
            ) : (
              <p>This page is empty.</p>
            )
          ) : (
            <MilestoneList goalId={goal.id} initialMilestones={milestonePage.items} />
          )}
          <nav className="pagination" aria-label="Milestones pages">
            {hasPreviousPage(milestonePage) ? (
              <Link
                className="btn-quiet"
                href={goalHref({ id, milestonesPage: milestonesPage - 1 })}
              >
                Previous
              </Link>
            ) : null}
            <span className="pagination-status">{milestonesStatus}</span>
            {hasNextPage(milestonePage) ? (
              <Link
                className="btn-quiet"
                href={goalHref({ id, milestonesPage: milestonesPage + 1 })}
              >
                Next
              </Link>
            ) : null}
          </nav>
        </section>

        <section className="panel" aria-labelledby="goal-tasks-title">
          <h2 id="goal-tasks-title">Tasks</h2>
          {taskPage.items.length === 0 ? (
            taskPage.total === 0 ? (
              <TaskList
                initialTasks={[]}
                emptyTitle="No tasks for this goal yet."
                emptyDescription="Add a task to put this goal into motion."
                emptyActionHref={`/tasks/new?goalId=${goal.id}`}
                emptyActionLabel="Add task"
              />
            ) : (
              <p>This page is empty.</p>
            )
          ) : (
            <TaskList
              initialTasks={taskPage.items}
              emptyTitle="No tasks for this goal yet."
              emptyDescription="Add a task to put this goal into motion."
              emptyActionHref={`/tasks/new?goalId=${goal.id}`}
              emptyActionLabel="Add task"
            />
          )}
          <nav className="pagination" aria-label="Tasks pages">
            {hasPreviousPage(taskPage) ? (
              <Link className="btn-quiet" href={goalHref({ id, tasksPage: tasksPage - 1 })}>
                Previous
              </Link>
            ) : null}
            <span className="pagination-status">{tasksStatus}</span>
            {hasNextPage(taskPage) ? (
              <Link className="btn-quiet" href={goalHref({ id, tasksPage: tasksPage + 1 })}>
                Next
              </Link>
            ) : null}
          </nav>
        </section>
      </div>
    </div>
  );
}
