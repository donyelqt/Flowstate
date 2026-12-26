import type { Metadata } from 'next';
import Link from 'next/link';

import { GoalStatusControl } from '@/components/GoalStatusControl';
import { MilestoneList } from '@/components/MilestoneList';
import { TaskList } from '@/components/TaskList';
import { toActionError } from '@/lib/domain';
import type { Goal, Milestone, Task } from '@/server/db/schema';

import { goalModule } from '@/server/db/adapters/goals';
import { milestoneModule } from '@/server/db/adapters/milestones';
import { taskModule } from '@/server/db/adapters/tasks';
import { requirePageUserId } from '@/server/session';

export const metadata: Metadata = {
  title: 'Goal - Flowstate',
  description: 'Track a goal with its milestones and tasks.',
};

type GoalDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function GoalDetailPage({ params }: GoalDetailPageProps) {
  const userId = await requirePageUserId();
  const { id } = await params;

  let goal: Goal;
  let milestones: Milestone[];
  let tasks: Task[];

  try {
    goal = await goalModule.getGoal(userId, id);
    const milestonePage = await milestoneModule.listMilestones(userId, id, { limit: 100 });
    const taskPage = await taskModule.listTasks(userId, { goalId: id, limit: 100 });
    milestones = milestonePage.items;
    tasks = taskPage.items;
  } catch (error) {
    const failure = toActionError(error, 'Could not load this goal. Try again.');

    return (
      <div className="container page">
        <header className="page-head">
          <div>
            <p className="eyebrow">Plan</p>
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

  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Goal</p>
          <h1>{goal.title}</h1>
          <p className="page-lede">
            {goal.description ?? 'No description yet.'}
          </p>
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
          <MilestoneList goalId={goal.id} initialMilestones={milestones} />
        </section>

        <section className="panel" aria-labelledby="goal-tasks-title">
          <h2 id="goal-tasks-title">Tasks</h2>
          <TaskList
            initialTasks={tasks}
            emptyTitle="No tasks for this goal yet."
            emptyDescription="Add a task to put this goal into motion."
            emptyActionHref={`/tasks/new?goalId=${goal.id}`}
            emptyActionLabel="Add task"
          />
        </section>
      </div>
    </div>
  );
}
