import type { ReactElement } from 'react';

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { toggleTaskCompleteActionMock } = vi.hoisted(() => ({
  toggleTaskCompleteActionMock: vi.fn(),
}));

vi.mock('@/server/actions/tasks', () => ({
  createTaskAction: vi.fn(),
  listTasksAction: vi.fn(),
  updateTaskAction: vi.fn(),
  toggleTaskCompleteAction: toggleTaskCompleteActionMock,
}));

import { TaskList } from '@/components/TaskList';
import { ToastProvider } from '@/components/Toaster';
import type { Task } from '@/server/db/schema';

const GOAL_ID = '11111111-1111-4111-8111-111111111111';
const TASK_ID = '33333333-3333-4333-8333-333333333333';

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: TASK_ID,
    goalId: GOAL_ID,
    milestoneId: null,
    title: 'Draft spec',
    description: 'Write the first spec',
    priority: 'high',
    dueDate: '2026-12-26',
    isComplete: false,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  };
}

function renderWithToasts(ui: ReactElement) {
  return render(ui, { wrapper: ToastProvider });
}

describe('TaskList', () => {
  beforeEach(() => {
    toggleTaskCompleteActionMock.mockReset();
  });

  it('renders task priority, due date, status, and description', () => {
    renderWithToasts(
      <TaskList
        initialTasks={[
          makeTask(),
          makeTask({
            id: '44444444-4444-4444-8444-444444444444',
            title: 'Archive notes',
            description: null,
            priority: 'low',
            dueDate: null,
            isComplete: true,
          }),
        ]}
      />,
    );

    expect(screen.getByText('Draft spec')).toBeVisible();
    expect(screen.getByText('Write the first spec')).toBeVisible();
    expect(screen.getByText('High')).toBeVisible();
    expect(screen.getByText('Due 2026-12-26')).toBeVisible();
    expect(screen.getByText('Open')).toBeVisible();
    expect(screen.getByText('Archive notes')).toBeVisible();
    expect(screen.getByText('Low')).toBeVisible();
    expect(screen.getByText('No due date')).toBeVisible();
    expect(screen.getByText('Complete')).toBeVisible();
  });

  it('renders default and custom empty states', () => {
    const { unmount } = renderWithToasts(<TaskList initialTasks={[]} />);
    expect(screen.getByRole('heading', { name: 'No tasks yet.' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Create a task' })).toHaveAttribute(
      'href',
      '/tasks/new',
    );
    unmount();

    renderWithToasts(
      <TaskList
        initialTasks={[]}
        emptyTitle="Your day is clear."
        emptyDescription="Nothing is due today."
        emptyActionHref="/daily"
        emptyActionLabel="View daily plan"
      />,
    );
    expect(screen.getByRole('heading', { name: 'Your day is clear.' })).toBeVisible();
    expect(screen.getByText('Nothing is due today.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'View daily plan' })).toHaveAttribute(
      'href',
      '/daily',
    );
  });

  it('toggles a task complete and updates the row', async () => {
    const user = userEvent.setup();
    toggleTaskCompleteActionMock.mockResolvedValue({
      ok: true,
      data: makeTask({ isComplete: true }),
    });
    renderWithToasts(<TaskList initialTasks={[makeTask()]} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Draft spec' });
    await user.click(checkbox);

    await waitFor(() => {
      expect(toggleTaskCompleteActionMock).toHaveBeenCalledWith(TASK_ID, true);
    });
    await waitFor(() => {
      expect(checkbox).toBeChecked();
    });
    const row = screen.getByText('Draft spec').closest('li') as HTMLElement;
    expect(row).toHaveClass('is-complete');
    expect(within(row).getByText('Complete')).toBeVisible();
    expect(within(row).queryByText('Open')).not.toBeInTheDocument();
  });

  it('updates the task list when initialTasks prop changes', () => {
    const { rerender } = renderWithToasts(
      <TaskList
        initialTasks={[
          makeTask(),
          makeTask({
            id: '44444444-4444-4444-8444-444444444444',
            title: 'Archive notes',
            isComplete: false,
          }),
        ]}
      />,
    );
    expect(screen.getByText('Draft spec')).toBeVisible();
    expect(screen.getByText('Archive notes')).toBeVisible();

    rerender(
      <TaskList
        initialTasks={[
          makeTask({
            id: '44444444-4444-4444-8444-444444444444',
            title: 'Archive notes',
            isComplete: true,
          }),
        ]}
      />,
    );

    expect(screen.queryByText('Draft spec')).not.toBeInTheDocument();
    expect(screen.getByText('Archive notes')).toBeVisible();
  });

  it('shows API and network errors as toasts without changing the task row', async () => {
    const user = userEvent.setup();
    toggleTaskCompleteActionMock
      .mockResolvedValueOnce({
        ok: false,
        error: { code: 'DATABASE_ERROR', message: 'Could not update task right now.' },
      })
      .mockRejectedValueOnce(new Error('network down'));
    renderWithToasts(<TaskList initialTasks={[makeTask()]} />);

    const checkbox = screen.getByRole('checkbox', { name: 'Draft spec' });
    await user.click(checkbox);
    const firstError = await screen.findByRole('alert');
    expect(firstError).toHaveClass('toast-error');
    expect(firstError).toHaveTextContent('Could not update task right now.');
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    await user.click(checkbox);

    const secondError = await screen.findByRole('alert');
    expect(secondError).toHaveTextContent('Could not update task. Try again.');
    expect(checkbox).not.toBeChecked();
    expect(screen.queryByRole('alert')).toBe(secondError);
  });
});
