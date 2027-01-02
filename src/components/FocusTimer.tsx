'use client';

import { useEffect, useState, type FormEvent } from 'react';

import { EmptyState } from '@/components/EmptyState';
import {
  formatFocusDuration,
  formatFocusTimer,
  getActiveFocusElapsedMs,
  getFocusDurationMs,
  getTrackedTimeByTask,
  sumCompletedFocusDurations,
} from '@/lib/focusUtils';
import { startFocusSessionAction, stopFocusSessionAction } from '@/server/actions/focus';
import type { FocusSession, Task } from '@/server/db/schema';

const FOCUS_LOCK_EVENT = 'flowstate:focus-lock';

type FocusTimerProps = {
  tasks: Task[];
  initialActiveSession: FocusSession | null;
  initialSessions: FocusSession[];
};

function broadcastFocusLock(active: boolean): void {
  window.dispatchEvent(new CustomEvent(FOCUS_LOCK_EVENT, { detail: { active } }));
}

function formatSessionTimestamp(value: Date): string {
  const date = new Date(value.getTime());
  const iso = date.toISOString();

  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

function getCompletedSessions(sessions: readonly FocusSession[]): FocusSession[] {
  return sessions.filter((session) => session.endedAt !== null);
}

export function FocusTimer({ tasks, initialActiveSession, initialSessions }: FocusTimerProps) {
  const [activeSession, setActiveSession] = useState<FocusSession | null>(initialActiveSession);
  const [sessions, setSessions] = useState<FocusSession[]>(initialSessions);
  const [selectedTaskId, setSelectedTaskId] = useState(
    initialActiveSession?.taskId ?? tasks[0]?.id ?? '',
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    setActiveSession(initialActiveSession);
  }, [initialActiveSession]);

  useEffect(() => {
    setSessions(initialSessions);
  }, [initialSessions]);

  useEffect(() => {
    if (tasks.length === 0) {
      setSelectedTaskId('');
      return;
    }

    setSelectedTaskId((current) =>
      tasks.some((task) => task.id === current) ? current : tasks[0].id,
    );
  }, [tasks]);

  useEffect(() => {
    if (!activeSession) {
      return;
    }

    setNow(new Date());

    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeSession]);

  const completedSessions = getCompletedSessions(sessions);
  const trackedByTask = getTrackedTimeByTask(completedSessions);
  const totalTrackedMs = sumCompletedFocusDurations(completedSessions);
  const taskTitles = new Map(tasks.map((task) => [task.id, task.title]));
  const activeTaskTitle = activeSession
    ? (taskTitles.get(activeSession.taskId) ?? 'this task')
    : null;
  const pickerValue = activeSession ? activeSession.taskId : selectedTaskId;
  const trackedRows = tasks
    .map((task) => ({ task, durationMs: trackedByTask[task.id] ?? 0 }))
    .filter((row) => row.durationMs > 0)
    .map((row) => ({
      ...row,
      share:
        totalTrackedMs > 0 ? Math.max(4, Math.round((row.durationMs / totalTrackedMs) * 100)) : 0,
    }));

  const isActive = Boolean(activeSession);
  const statusCopy = activeSession
    ? `Focusing on ${activeTaskTitle}.`
    : tasks.length === 0
      ? 'Add a task to start tracking focused time.'
      : 'Pick a task and start a focus session.';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (pending) {
      return;
    }

    setError(null);

    if (activeSession) {
      setPending(true);

      try {
        const result = await stopFocusSessionAction({ sessionId: activeSession.id });

        if (!result.ok) {
          setError(result.error.message);
          return;
        }

        setActiveSession(null);
        setSessions((current) => {
          const exists = current.some((session) => session.id === result.data.id);

          if (!exists) {
            return [result.data, ...current];
          }

          return current.map((session) => (session.id === result.data.id ? result.data : session));
        });
        broadcastFocusLock(false);
      } catch {
        setError('Could not stop focus session. Try again.');
      } finally {
        setPending(false);
      }

      return;
    }

    if (!selectedTaskId) {
      setError('Choose a task.');
      return;
    }

    setPending(true);

    try {
      const result = await startFocusSessionAction({ taskId: selectedTaskId });

      if (!result.ok) {
        setError(result.error.message);
        return;
      }

      setActiveSession(result.data);
      setNow(new Date());
      setSessions((current) => current.filter((session) => session.id !== result.data.id));
      broadcastFocusLock(true);
    } catch {
      setError('Could not start focus session. Try again.');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="focus-quiet">
      <section
        className="focus-room"
        data-active={isActive ? 'true' : 'false'}
        aria-labelledby="focus-timer-heading"
      >
        <div className="focus-room-head">
          <h2 id="focus-timer-heading">Focus timer</h2>
          <p className="focus-state">{isActive ? 'Session running' : 'No active session'}</p>
        </div>
        <p className="focus-status" aria-live="polite">
          {statusCopy}
        </p>
        {tasks.length === 0 ? (
          <div className="focus-stage-empty">
            <EmptyState
              title="No tasks to focus on."
              description="Create a task under a goal, then return here to start a focus session."
              actionHref="/tasks/new"
              actionLabel="Create a task"
            />
          </div>
        ) : (
          <>
            {activeSession ? (
              <p
                className="focus-timer"
                role="timer"
                aria-label="Elapsed focus time"
                suppressHydrationWarning
              >
                {formatFocusTimer(getActiveFocusElapsedMs(activeSession, now))}
              </p>
            ) : (
              <p className="focus-timer focus-timer-idle" aria-hidden="true">
                00:00:00
              </p>
            )}
            <form className="focus-form" onSubmit={handleSubmit} noValidate>
              {error ? (
                <p className="form-error" role="alert">
                  {error}
                </p>
              ) : null}
              <div className="focus-controls">
                <div className="field">
                  <label className="field-label" htmlFor="focus-task">
                    Task
                  </label>
                  <select
                    id="focus-task"
                    name="taskId"
                    className="field-input"
                    value={pickerValue}
                    disabled={Boolean(activeSession) || pending}
                    onChange={(event) => setSelectedTaskId(event.target.value)}
                  >
                    {tasks.map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.title}
                        {task.isComplete ? ' (complete)' : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="btn-primary" disabled={pending}>
                  {activeSession
                    ? pending
                      ? 'Stopping...'
                      : 'Stop focus'
                    : pending
                      ? 'Starting...'
                      : 'Start focus'}
                </button>
              </div>
            </form>
          </>
        )}
      </section>

      <div className="focus-ledger">
        <section className="panel focus-tracked-panel" aria-labelledby="focus-tracked-heading">
          <div className="focus-panel-head">
            <h2 className="section-title" id="focus-tracked-heading">
              Tracked time
            </h2>
            <p className="focus-total">Total tracked: {formatFocusDuration(totalTrackedMs)}</p>
          </div>
          {trackedRows.length === 0 ? (
            <p className="focus-empty-copy">Completed sessions roll up here by task.</p>
          ) : (
            <ul className="focus-tracked-list">
              {trackedRows.map(({ task, durationMs, share }) => (
                <li className="focus-tracked-row" key={task.id}>
                  <div className="focus-tracked-line">
                    <span className="focus-tracked-task">{task.title}</span>
                    <span className="focus-tracked-duration">
                      {formatFocusDuration(durationMs)}
                    </span>
                  </div>
                  <div className="focus-bar" aria-hidden="true">
                    <span style={{ width: `${share}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel focus-history-panel" aria-labelledby="focus-history-heading">
          <h2 className="section-title" id="focus-history-heading">
            Session history
          </h2>
          {completedSessions.length === 0 ? (
            <p className="focus-empty-copy">No completed focus sessions yet.</p>
          ) : (
            <ul className="focus-session-list">
              {completedSessions.map((session) => (
                <li className="focus-session-row" key={session.id}>
                  <div>
                    <div className="focus-session-task">
                      {taskTitles.get(session.taskId) ?? 'Focus session'}
                    </div>
                    <div className="focus-session-time">
                      {formatSessionTimestamp(session.startedAt)}
                    </div>
                  </div>
                  <span className="focus-session-duration">
                    {formatFocusDuration(getFocusDurationMs(session))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
