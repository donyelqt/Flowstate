import type { Metadata } from 'next';
import Link from 'next/link';

import { TaskForm } from '@/components/TaskForm';
import { toActionError } from '@/lib/domain';

import { goalModule } from '@/server/db/adapters/goals';
import { requirePageUserId } from '@/server/session';

export const metadata: Metadata = {
  title: 'New task - Flowstate',
  description: 'Create a task under a goal or milestone with a priority and due date.',
};

type NewTaskPageProps = {
  searchParams: Promise<{ goalId?: string | string[] }>;
};

export default async function NewTaskPage({ searchParams }: NewTaskPageProps) {
  const userId = await requirePageUserId();
  const params = await searchParams;
  const rawGoalId = Array.isArray(params.goalId) ? params.goalId[0] : params.goalId;

  let goals: { id: string; title: string }[];
  try {
    const page = await goalModule.listGoals(userId, { limit: 100 });
    goals = page.items.map((goal) => ({ id: goal.id, title: goal.title }));
  } catch (error) {
    const failure = toActionError(error, 'Could not load goals. Try again.');

    return (
      <div className="container page">
        <header className="page-head">
          <div>
            <p className="eyebrow">Execute</p>
            <h1>New task</h1>
          </div>
          <div className="page-actions">
            <Link className="btn-quiet" href="/tasks">
              Back to tasks
            </Link>
          </div>
        </header>
        <div className="panel error-state" role="alert">
          <h2>Goals could not load.</h2>
          <p>{failure.message}</p>
          <Link className="btn-primary" href="/tasks/new">
            Try again
          </Link>
        </div>
      </div>
    );
  }

  const initialGoalId =
    rawGoalId && goals.some((goal) => goal.id === rawGoalId) ? rawGoalId : undefined;

  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Execute</p>
          <h1>New task</h1>
          <p className="page-lede">
            Attach work to a goal or milestone, then set its priority and due date.
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn-quiet" href="/tasks">
            Back to tasks
          </Link>
        </div>
      </header>

      <section className="panel panel-narrow" aria-label="Create task form">
        <TaskForm goals={goals} initialGoalId={initialGoalId} />
      </section>
    </div>
  );
}
