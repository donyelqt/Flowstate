import type { Metadata } from 'next';
import Link from 'next/link';

import { TaskList } from '@/components/TaskList';
import { getTodayIsoDate } from '@/lib/dailyPlan';
import { toActionError, type Page } from '@/lib/domain';
import type { Task } from '@/server/db/schema';
import { dailyPlanModule } from '@/server/db/adapters/dailyPlan';
import { requirePageUserId } from '@/server/session';

export const metadata: Metadata = {
  title: 'Daily plan - Flowstate',
  description: "Today's tasks, due today or overdue, ordered by priority.",
};

export default async function DailyPage() {
  const userId = await requirePageUserId();
  const today = getTodayIsoDate();

  let page: Page<Task>;
  try {
    page = await dailyPlanModule.buildDailyPlan(userId, today, { limit: 100 });
  } catch (error) {
    const failure = toActionError(error, 'Could not load your daily plan. Try again.');

    return (
      <div className="container page">
        <header className="page-head">
          <div>
            <p className="eyebrow">Today</p>
            <h1>Daily plan</h1>
          </div>
        </header>
        <div className="panel error-state" role="alert">
          <h2>Your daily plan could not load.</h2>
          <p>{failure.message}</p>
          <Link className="btn-primary" href="/daily">
            Try again
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Today</p>
          <h1>Daily plan</h1>
          <p className="page-lede">
            {page.total} {page.total === 1 ? 'task is' : 'tasks are'} due today or earlier, ordered
            by priority.
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn-primary" href="/tasks/new">
            New task
          </Link>
        </div>
      </header>

      <section className="panel" aria-label="Daily plan tasks">
        <TaskList
          initialTasks={page.items}
          emptyTitle="Your day is clear."
          emptyDescription="Unfinished tasks due today or earlier collect here, in priority order."
          emptyActionHref="/tasks/new"
          emptyActionLabel="Create a task"
        />
      </section>
    </div>
  );
}
