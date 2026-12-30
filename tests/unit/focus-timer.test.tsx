import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { startFocusSessionActionMock, stopFocusSessionActionMock } = vi.hoisted(() => ({
  startFocusSessionActionMock: vi.fn(),
  stopFocusSessionActionMock: vi.fn(),
}));

vi.mock('@/server/actions/focus', () => ({
  startFocusSessionAction: startFocusSessionActionMock,
  stopFocusSessionAction: stopFocusSessionActionMock,
}));

import { FocusTimer } from '@/components/FocusTimer';
import type { FocusSession, Task } from '@/server/db/schema';

const USER_ID = 'user-1';
const GOAL_ID = '11111111-1111-4111-8111-111111111111';
const TASK_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_TASK_ID = '33333333-3333-4333-8333-333333333333';
const SESSION_ID = '44444444-4444-4444-8444-444444444444';
const EXISTING_SESSION_ID = '55555555-5555-4555-8555-555555555555';

const STARTED_AT = new Date('2026-12-30T08:00:00.000Z');
const STOPPED_AT = new Date('2026-12-30T08:01:00.000Z');
const OLDER_START = new Date('2026-12-30T07:00:00.000Z');
const OLDER_END = new Date('2026-12-30T07:30:00.000Z');

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: TASK_ID,
    goalId: GOAL_ID,
    milestoneId: null,
    title: 'Draft spec',
    description: null,
    priority: 'high',
    dueDate: '2026-12-30',
    isComplete: false,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeSession(overrides: Partial<FocusSession> = {}): FocusSession {
  return {
    id: SESSION_ID,
    userId: USER_ID,
    taskId: TASK_ID,
    startedAt: STARTED_AT,
    endedAt: null,
    createdAt: STARTED_AT,
    ...overrides,
  };
}

describe('FocusTimer', () => {
  beforeEach(() => {
    startFocusSessionActionMock.mockReset();
    stopFocusSessionActionMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the empty state when there are no tasks', () => {
    render(<FocusTimer tasks={[]} initialActiveSession={null} initialSessions={[]} />);

    expect(screen.getByText('Add a task to start tracking focused time.')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'No tasks to focus on.' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Create a task' })).toHaveAttribute(
      'href',
      '/tasks/new',
    );
    expect(screen.queryByRole('button', { name: 'Start focus' })).not.toBeInTheDocument();
  });

  it('starts a session for the selected task and ticks the elapsed timer', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(STARTED_AT);
    startFocusSessionActionMock.mockResolvedValue({
      ok: true,
      data: makeSession({ taskId: OTHER_TASK_ID }),
    });

    const draftTask = makeTask();
    const otherTask = makeTask({
      id: OTHER_TASK_ID,
      title: 'Ship release',
      isComplete: true,
    });

    render(
      <FocusTimer
        tasks={[draftTask, otherTask]}
        initialActiveSession={null}
        initialSessions={[]}
      />,
    );

    expect(screen.getByText('Pick a task and start a focus session.')).toBeVisible();
    expect(screen.getByRole('option', { name: 'Draft spec' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Ship release (complete)' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Task'), { target: { value: OTHER_TASK_ID } });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Start focus' }));
    });

    expect(startFocusSessionActionMock).toHaveBeenCalledWith({ taskId: OTHER_TASK_ID });
    expect(screen.getByText('Focusing on Ship release.')).toBeVisible();
    expect(screen.getByLabelText('Task')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Stop focus' })).toBeEnabled();

    const timer = screen.getByRole('timer', { name: 'Elapsed focus time' });
    expect(timer).toHaveTextContent('00:00:00');

    act(() => {
      vi.advanceTimersByTime(65_000);
    });

    expect(timer).toHaveTextContent('00:01:05');
  });

  it('restores an active session and rolls up completed durations by task', () => {
    const activeSession = makeSession();
    const completedSession = makeSession({
      id: EXISTING_SESSION_ID,
      startedAt: OLDER_START,
      endedAt: OLDER_END,
      createdAt: OLDER_START,
    });
    const otherTask = makeTask({ id: OTHER_TASK_ID, title: 'Ship release' });

    render(
      <FocusTimer
        tasks={[makeTask(), otherTask]}
        initialActiveSession={activeSession}
        initialSessions={[completedSession]}
      />,
    );

    expect(screen.getByText('Focusing on Draft spec.')).toBeVisible();
    expect(screen.getByLabelText('Task')).toHaveValue(TASK_ID);
    expect(screen.getByLabelText('Task')).toBeDisabled();
    expect(screen.getByRole('timer', { name: 'Elapsed focus time' })).toBeVisible();

    const history = screen.getByRole('region', { name: 'Session history' });
    expect(within(history).getByText('2026-12-30 07:00 UTC')).toBeVisible();
    expect(within(history).getByText('30m')).toBeVisible();

    const tracked = screen.getByRole('region', { name: 'Tracked time' });
    expect(within(tracked).getByText('30m')).toBeVisible();
    expect(within(tracked).getByText('Total tracked: 30m')).toBeVisible();
  });

  it('stops the active session, records history, and updates tracked time', async () => {
    const user = userEvent.setup();
    const activeSession = makeSession();
    const stoppedSession = makeSession({ endedAt: STOPPED_AT });
    const completedSession = makeSession({
      id: EXISTING_SESSION_ID,
      startedAt: OLDER_START,
      endedAt: OLDER_END,
      createdAt: OLDER_START,
    });
    stopFocusSessionActionMock.mockResolvedValue({ ok: true, data: stoppedSession });

    render(
      <FocusTimer
        tasks={[makeTask()]}
        initialActiveSession={activeSession}
        initialSessions={[completedSession]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Stop focus' }));

    expect(stopFocusSessionActionMock).toHaveBeenCalledWith({ sessionId: SESSION_ID });
    expect(screen.getByRole('button', { name: 'Start focus' })).toBeVisible();
    expect(screen.queryByRole('timer', { name: 'Elapsed focus time' })).not.toBeInTheDocument();

    const history = screen.getByRole('region', { name: 'Session history' });
    expect(within(history).getAllByRole('listitem')).toHaveLength(2);
    expect(within(history).getByText('2026-12-30 08:00 UTC')).toBeVisible();
    expect(within(history).getByText('1m')).toBeVisible();

    const tracked = screen.getByRole('region', { name: 'Tracked time' });
    expect(within(tracked).getAllByRole('listitem')).toHaveLength(1);
    expect(within(tracked).getByText('31m')).toBeVisible();
    expect(within(tracked).getByText('Total tracked: 31m')).toBeVisible();
  });

  it('replaces an existing stopped session instead of duplicating it', async () => {
    const user = userEvent.setup();
    const activeSession = makeSession();
    const existingSession = makeSession();
    const stoppedSession = makeSession({ endedAt: STOPPED_AT });
    stopFocusSessionActionMock.mockResolvedValue({ ok: true, data: stoppedSession });

    render(
      <FocusTimer
        tasks={[makeTask()]}
        initialActiveSession={activeSession}
        initialSessions={[existingSession]}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Stop focus' }));

    const history = screen.getByRole('region', { name: 'Session history' });
    expect(within(history).getAllByRole('listitem')).toHaveLength(1);
    expect(within(history).getByText('1m')).toBeVisible();

    const tracked = screen.getByRole('region', { name: 'Tracked time' });
    expect(within(tracked).getByText('Total tracked: 1m')).toBeVisible();
  });

  it('shows API and network errors when starting a session', async () => {
    const user = userEvent.setup();
    startFocusSessionActionMock
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: 'CONFLICT',
          message: 'A focus session is already running. Stop it before starting another.',
        },
      })
      .mockRejectedValueOnce(new Error('network down'));

    render(<FocusTimer tasks={[makeTask()]} initialActiveSession={null} initialSessions={[]} />);

    await user.click(screen.getByRole('button', { name: 'Start focus' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A focus session is already running. Stop it before starting another.',
    );
    expect(screen.getByText('Pick a task and start a focus session.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Start focus' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not start focus session. Try again.',
    );
  });

  it('keeps the active session visible when stopping fails', async () => {
    const user = userEvent.setup();
    stopFocusSessionActionMock
      .mockResolvedValueOnce({
        ok: false,
        error: { code: 'CONFLICT', message: 'This focus session has already ended.' },
      })
      .mockRejectedValueOnce(new Error('network down'));

    render(
      <FocusTimer tasks={[makeTask()]} initialActiveSession={makeSession()} initialSessions={[]} />,
    );

    await user.click(screen.getByRole('button', { name: 'Stop focus' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This focus session has already ended.',
    );
    expect(screen.getByText('Focusing on Draft spec.')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Stop focus' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not stop focus session. Try again.',
    );
    expect(screen.getByText('Focusing on Draft spec.')).toBeVisible();
    expect(screen.getByRole('timer', { name: 'Elapsed focus time' })).toBeVisible();
  });
});
