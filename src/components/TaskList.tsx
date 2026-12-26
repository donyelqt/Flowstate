'use client';

import { useEffect, useState } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { PRIORITY_LABELS } from '@/lib/taskUtils';
import type { Task } from '@/server/db/schema';
import { toggleTaskCompleteAction } from '@/server/actions/tasks';

type TaskListProps = {
  initialTasks: Task[];
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionHref?: string;
  emptyActionLabel?: string;
};

export function TaskList({
  initialTasks,
  emptyTitle = 'No tasks yet.',
  emptyDescription = 'Add a task under a goal so it can show up in your daily plan.',
  emptyActionHref = '/tasks/new',
  emptyActionLabel = 'Create a task',
}: TaskListProps) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTasks(initialTasks);
  }, [initialTasks]);

  const handleToggle = async (task: Task) => {
    if (pendingId) {
      return;
    }

    setError(null);
    setPendingId(task.id);

    try {
      const result = await toggleTaskCompleteAction(task.id, !task.isComplete);

      if (!result.ok) {
        setError(result.error.message);
        setPendingId(null);
        return;
      }

      setTasks((current) =>
        current.map((item) => (item.id === task.id ? result.data : item)),
      );
      setPendingId(null);
    } catch {
      setError('Could not update task. Try again.');
      setPendingId(null);
    }
  };

  if (tasks.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionHref={emptyActionHref}
        actionLabel={emptyActionLabel}
      />
    );
  }

  return (
    <div className="task-list-panel">
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <ul className="task-list">
        {tasks.map((task) => (
          <li
            className={task.isComplete ? 'task-row is-complete' : 'task-row'}
            key={task.id}
          >
            <label className="task-check">
              <input
                type="checkbox"
                checked={task.isComplete}
                disabled={pendingId === task.id}
                onChange={() => handleToggle(task)}
              />
              <span className="task-title">{task.title}</span>
            </label>
            <div className="task-meta">
              <span className={`priority-tag priority-${task.priority}`}>
                {PRIORITY_LABELS[task.priority]}
              </span>
              <span>{task.dueDate ? `Due ${task.dueDate}` : 'No due date'}</span>
              <span>{task.isComplete ? 'Complete' : 'Open'}</span>
            </div>
            {task.description ? <p className="task-description">{task.description}</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
