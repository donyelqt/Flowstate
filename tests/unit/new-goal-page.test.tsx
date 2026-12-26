import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

vi.mock('@/server/actions/goals', () => ({
  createGoalAction: vi.fn(),
}));

import NewGoalPage from '@/app/(protected)/goals/new/page';

describe('NewGoalPage', () => {
  it('renders the create goal page and form', () => {
    render(<NewGoalPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'New goal' })).toBeVisible();
    expect(
      screen.getByText('Name the outcome. Add a deadline so milestones and tasks have a target.'),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to goals' })).toHaveAttribute('href', '/goals');
    expect(screen.getByLabelText('Title')).toBeVisible();
    expect(screen.getByLabelText('Description')).toBeVisible();
    expect(screen.getByLabelText('Deadline')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Create goal' })).toBeVisible();
  });
});
