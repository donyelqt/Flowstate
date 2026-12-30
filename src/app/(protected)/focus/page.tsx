import type { Metadata } from 'next';
import Link from 'next/link';

import { FocusTimer } from '@/components/FocusTimer';
import { toActionError } from '@/lib/domain';
import { focusModule } from '@/server/db/adapters/focus';
import { taskModule } from '@/server/db/adapters/tasks';
import { requirePageUserId } from '@/server/session';

export const metadata: Metadata = {
  title: 'Focus - Flowstate',
  description: 'Start a focus session against a task and track your focused time.',
};

export default async function FocusPage() {
  const userId = await requirePageUserId();

  let activeSession;
  let sessionsPage;
  let tasksPage;

  try {
    [activeSession, sessionsPage, tasksPage] = await Promise.all([
      focusModule.getActiveFocusSession(userId),
      focusModule.listFocusSessions(userId, { limit: 100 }),
      taskModule.listTasks(userId, { limit: 100 }),
    ]);
  } catch (error) {
    const failure = toActionError(error, 'Could not load focus sessions. Try again.');

    return (
      <div className="page">
        <header className="page-head">
          <div>
            <h1>Focus</h1>
          </div>
        </header>
        <div className="panel error-state" role="alert">
          <h2>Focus could not load.</h2>
          <p>{failure.message}</p>
          <Link className="btn-primary" href="/focus">
            Try again
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Focus</h1>
          <p className="page-lede">
            Start a focus session against a task, stop when you are done, and see tracked time roll
            up by task.
          </p>
        </div>
      </header>

      <FocusTimer
        tasks={tasksPage.items}
        initialActiveSession={activeSession}
        initialSessions={sessionsPage.items}
      />
    </div>
  );
}
