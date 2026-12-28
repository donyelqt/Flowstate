import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  pushMock,
  refreshMock,
  createTaskActionMock,
  listMilestonesActionMock,
  listGoalsActionMock,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  refreshMock: vi.fn(),
  createTaskActionMock: vi.fn(),
  listMilestonesActionMock: vi.fn(),
  listGoalsActionMock: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

vi.mock('@/server/actions/tasks', () => ({
  createTaskAction: createTaskActionMock,
}));

vi.mock('@/server/actions/milestones', () => ({
  addMilestoneAction: vi.fn(),
  setMilestoneCompleteAction: vi.fn(),
  listMilestonesAction: listMilestonesActionMock,
}));

vi.mock('@/server/actions/goals', () => ({
  listGoalsAction: listGoalsActionMock,
}));

import { TaskForm } from '@/components/TaskForm';

const GOAL_ID = '11111111-1111-4111-8111-111111111111';
const MILESTONE_ID = '22222222-2222-4222-8222-222222222222';

const goals = [{ id: GOAL_ID, title: 'Launch Flowstate' }];

function makeMilestonePage() {
  return {
    items: [
      {
        id: MILESTONE_ID,
        goalId: GOAL_ID,
        title: 'Design',
        order: 0,
        isComplete: false,
      },
    ],
    total: 1,
    limit: 100,
    offset: 0,
  };
}

describe('TaskForm', () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    createTaskActionMock.mockReset();
    listMilestonesActionMock.mockReset();
    listMilestonesActionMock.mockResolvedValue({ ok: true, data: makeMilestonePage() });
    listGoalsActionMock.mockReset();
  });

  it('shows an empty state linking to goal creation when no goals exist', () => {
    render(<TaskForm goals={[]} />);

    expect(screen.getByRole('heading', { name: 'Create a goal first.' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Create a goal' })).toHaveAttribute(
      'href',
      '/goals/new',
    );
  });

  it('validates required task title and goal and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    render(<TaskForm goals={goals} />);

    await user.click(screen.getByRole('button', { name: 'Create task' }));

    expect(await screen.findByText('Enter a task title.')).toBeVisible();
    expect(screen.getByText('Choose a goal.')).toBeVisible();
    expect(screen.getByLabelText('Title')).toHaveFocus();
    expect(createTaskActionMock).not.toHaveBeenCalled();
  });

  it('saves a task with its goal, milestone, priority, description, and due date', async () => {
    const user = userEvent.setup();
    createTaskActionMock.mockResolvedValue({
      ok: true,
      data: {
        id: '33333333-3333-4333-8333-333333333333',
        goalId: GOAL_ID,
        milestoneId: MILESTONE_ID,
        title: 'Draft spec',
        description: 'Write the first spec',
        priority: 'high',
        dueDate: '2026-12-31',
        isComplete: false,
        createdAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    });
    render(<TaskForm goals={goals} />);

    await user.selectOptions(screen.getByLabelText('Goal'), GOAL_ID);
    await waitFor(() => {
      expect(listMilestonesActionMock).toHaveBeenCalledWith(GOAL_ID, { limit: 100 });
    });
    await screen.findByRole('option', { name: 'Design' });

    await user.type(screen.getByLabelText('Title'), '  Draft spec  ');
    await user.type(screen.getByLabelText('Description'), 'Write the first spec');
    await user.selectOptions(screen.getByLabelText('Milestone'), MILESTONE_ID);
    await user.selectOptions(screen.getByLabelText('Priority'), 'high');
    fireEvent.change(screen.getByLabelText('Due date'), {
      target: { value: '2026-12-31' },
    });
    await user.click(screen.getByRole('button', { name: 'Create task' }));

    await waitFor(() => {
      expect(createTaskActionMock).toHaveBeenCalledWith({
        goalId: GOAL_ID,
        milestoneId: MILESTONE_ID,
        title: 'Draft spec',
        description: 'Write the first spec',
        priority: 'high',
        dueDate: '2026-12-31',
      });
    });
    expect(pushMock).toHaveBeenCalledWith('/tasks');
    expect(refreshMock).toHaveBeenCalled();
  });

  it('preselects the initial goal and loads its milestones', async () => {
    render(<TaskForm goals={goals} initialGoalId={GOAL_ID} />);

    expect(await screen.findByLabelText('Goal')).toHaveValue(GOAL_ID);
    await waitFor(() => {
      expect(listMilestonesActionMock).toHaveBeenCalledWith(GOAL_ID, { limit: 100 });
    });
    expect(await screen.findByRole('option', { name: 'Design' })).toBeVisible();
  });

  it('shows milestone load errors', async () => {
    const user = userEvent.setup();
    listMilestonesActionMock.mockResolvedValueOnce({
      ok: false,
      error: { code: 'DATABASE_ERROR', message: 'Could not load milestones.' },
    });
    render(<TaskForm goals={goals} />);

    await user.selectOptions(screen.getByLabelText('Goal'), GOAL_ID);

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load milestones.');
    expect(screen.getByLabelText('Milestone')).toBeEnabled();
  });

  it('shows milestone network failures with a fallback message', async () => {
    const user = userEvent.setup();
    listMilestonesActionMock.mockRejectedValueOnce(new Error('network down'));
    render(<TaskForm goals={goals} />);

    await user.selectOptions(screen.getByLabelText('Goal'), GOAL_ID);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load milestones. Try again.',
    );
  });

  it('shows server field errors and general action errors', async () => {
    const user = userEvent.setup();
    createTaskActionMock
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Check the highlighted fields.',
          fieldErrors: {
            goalId: 'Choose a valid goal.',
            priority: 'Choose high, medium, or low priority.',
          },
        },
      })
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: 'INVALID_RELATION',
          message: 'Choose a milestone that belongs to the selected goal.',
        },
      })
      .mockRejectedValueOnce(new Error('network down'));

    render(<TaskForm goals={goals} />);

    await user.selectOptions(screen.getByLabelText('Goal'), GOAL_ID);
    await user.type(screen.getByLabelText('Title'), 'Draft spec');
    await user.click(screen.getByRole('button', { name: 'Create task' }));

    expect(await screen.findByText('Choose a valid goal.')).toBeVisible();
    expect(screen.getByText('Choose high, medium, or low priority.')).toBeVisible();
    expect(screen.getByLabelText('Goal')).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Create task' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Choose a milestone that belongs to the selected goal.',
    );

    await user.click(screen.getByRole('button', { name: 'Create task' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Could not create task. Try again.');
    });
    expect(pushMock).not.toHaveBeenCalled();
  });

  it('loads the next page of goals and reports the total', async () => {
    const user = userEvent.setup();
    const manyGoals = Array.from({ length: 100 }, (_, index) => ({
      id: `goal-${index}`,
      title: `Goal ${index + 1}`,
    }));

    listGoalsActionMock.mockResolvedValue({
      ok: true,
      data: {
        items: Array.from({ length: 50 }, (_, index) => ({
          id: `goal-${100 + index}`,
          title: `Goal ${101 + index}`,
        })),
        total: 150,
        limit: 100,
        offset: 100,
      },
    });

    render(<TaskForm goals={manyGoals} />);

    expect(screen.getByRole('option', { name: 'Goal 100' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Load more goals' }));

    expect(await screen.findByRole('option', { name: 'Goal 150' })).toBeVisible();
    expect(screen.getByText('Showing 1-150 of 150 goals.')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Load more goals' })).toBeNull();
    expect(listGoalsActionMock).toHaveBeenCalledWith({ limit: 100, offset: 100 });
  });

  it('loads the next page of milestones and reports the total', async () => {
    const user = userEvent.setup();

    listMilestonesActionMock
      .mockResolvedValueOnce({
        ok: true,
        data: {
          items: Array.from({ length: 100 }, (_, index) => ({
            id: `milestone-${index}`,
            goalId: GOAL_ID,
            title: `Milestone ${index + 1}`,
            order: index,
            isComplete: false,
          })),
          total: 150,
          limit: 100,
          offset: 0,
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          items: Array.from({ length: 50 }, (_, index) => ({
            id: `milestone-${100 + index}`,
            goalId: GOAL_ID,
            title: `Milestone ${101 + index}`,
            order: 100 + index,
            isComplete: false,
          })),
          total: 150,
          limit: 100,
          offset: 100,
        },
      });

    render(<TaskForm goals={goals} />);

    await user.selectOptions(screen.getByLabelText('Goal'), GOAL_ID);
    expect(await screen.findByRole('option', { name: 'Milestone 100' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Load more milestones' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Load more milestones' }));

    expect(await screen.findByRole('option', { name: 'Milestone 150' })).toBeVisible();
    expect(screen.getByText('Showing 1-150 of 150 milestones.')).toBeVisible();
    expect(listMilestonesActionMock).toHaveBeenLastCalledWith(GOAL_ID, {
      limit: 100,
      offset: 100,
    });
  });
});
