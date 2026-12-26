import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Milestone } from '@/server/db/schema';

const { addMilestoneActionMock, setMilestoneCompleteActionMock } = vi.hoisted(() => ({
  addMilestoneActionMock: vi.fn(),
  setMilestoneCompleteActionMock: vi.fn(),
}));

vi.mock('@/server/actions/milestones', () => ({
  addMilestoneAction: addMilestoneActionMock,
  setMilestoneCompleteAction: setMilestoneCompleteActionMock,
}));

import { MilestoneList } from '@/components/MilestoneList';

const GOAL_ID = '11111111-1111-4111-8111-111111111111';
const MILESTONE_ID = '22222222-2222-4222-8222-222222222222';

function makeMilestone(overrides: Partial<Milestone> = {}): Milestone {
  return {
    id: MILESTONE_ID,
    goalId: GOAL_ID,
    title: 'Design',
    order: 0,
    isComplete: false,
    ...overrides,
  };
}

describe('MilestoneList', () => {
  beforeEach(() => {
    addMilestoneActionMock.mockReset();
    setMilestoneCompleteActionMock.mockReset();
  });

  it('renders an empty state when the goal has no milestones', () => {
    render(<MilestoneList goalId={GOAL_ID} initialMilestones={[]} />);

    expect(screen.getByRole('heading', { name: 'No milestones yet.' })).toBeVisible();
    expect(
      screen.getByText('Add checkpoints to break this goal into clear steps.'),
    ).toBeVisible();
  });

  it('validates a blank milestone title and focuses the input', async () => {
    const user = userEvent.setup();
    render(<MilestoneList goalId={GOAL_ID} initialMilestones={[]} />);

    await user.click(screen.getByRole('button', { name: 'Add milestone' }));

    expect(await screen.findByText('Enter a milestone title.')).toBeVisible();
    expect(screen.getByLabelText('Add milestone')).toHaveFocus();
    expect(addMilestoneActionMock).not.toHaveBeenCalled();
  });

  it('adds a milestone and appends it to the list', async () => {
    const user = userEvent.setup();
    addMilestoneActionMock.mockResolvedValue({
      ok: true,
      data: makeMilestone({ title: 'Design' }),
    });
    render(<MilestoneList goalId={GOAL_ID} initialMilestones={[]} />);

    await user.type(screen.getByLabelText('Add milestone'), 'Design');
    await user.click(screen.getByRole('button', { name: 'Add milestone' }));

    await waitFor(() => {
      expect(addMilestoneActionMock).toHaveBeenCalledWith(GOAL_ID, { title: 'Design' });
    });
    expect(await screen.findByText('Design')).toBeVisible();
    expect(screen.getByText('In progress')).toBeVisible();
    expect(screen.getByLabelText('Add milestone')).toHaveValue('');
    expect(screen.getByLabelText('Add milestone')).toHaveFocus();
  });

  it('marks a milestone complete and updates its row', async () => {
    const user = userEvent.setup();
    setMilestoneCompleteActionMock.mockResolvedValue({
      ok: true,
      data: makeMilestone({ isComplete: true }),
    });
    render(
      <MilestoneList
        goalId={GOAL_ID}
        initialMilestones={[makeMilestone({ title: 'Design' })]}
      />,
    );

    const checkbox = screen.getByRole('checkbox', { name: 'Design' });
    await user.click(checkbox);

    await waitFor(() => {
      expect(setMilestoneCompleteActionMock).toHaveBeenCalledWith(MILESTONE_ID, true);
    });
    await waitFor(() => {
      expect(checkbox).toBeChecked();
    });
    const row = screen.getByText('Complete').closest('li');
    expect(row).not.toBeNull();
    expect(within(row as HTMLElement).getByText('Design')).toHaveClass('is-complete');
  });

  it('shows server and network errors for add and toggle actions', async () => {
    const user = userEvent.setup();
    addMilestoneActionMock
      .mockResolvedValueOnce({
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Check the highlighted fields.',
          fieldErrors: { title: 'Keep the milestone under 120 characters.' },
        },
      })
      .mockResolvedValueOnce({
        ok: false,
        error: { code: 'DATABASE_ERROR', message: 'Could not add milestone right now.' },
      })
      .mockRejectedValueOnce(new Error('network down'));
    setMilestoneCompleteActionMock.mockResolvedValue({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Milestone not found.' },
    });

    render(
      <MilestoneList
        goalId={GOAL_ID}
        initialMilestones={[makeMilestone({ title: 'Build' })]}
      />,
    );

    const input = screen.getByLabelText('Add milestone');
    await user.type(input, 'Design');
    await user.click(screen.getByRole('button', { name: 'Add milestone' }));
    expect(await screen.findByText('Keep the milestone under 120 characters.')).toBeVisible();
    expect(input).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Add milestone' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not add milestone right now.');

    await user.click(screen.getByRole('button', { name: 'Add milestone' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Could not add milestone. Try again.');
    });

    await user.click(screen.getByRole('checkbox', { name: 'Build' }));
    expect(await screen.findByText('Milestone not found.')).toBeVisible();
    expect(screen.getByRole('checkbox', { name: 'Build' })).not.toBeChecked();
  });
});

