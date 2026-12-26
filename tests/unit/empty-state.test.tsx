import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EmptyState } from '@/components/EmptyState';

describe('EmptyState', () => {
  it('renders a title and description without an action', () => {
    render(<EmptyState title="No goals yet." description="Create a goal to get started." />);

    expect(screen.getByRole('heading', { name: 'No goals yet.' })).toBeVisible();
    expect(screen.getByText('Create a goal to get started.')).toBeVisible();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('renders an action link when both href and label are given', () => {
    const { unmount } = render(
      <EmptyState
        title="No goals yet."
        description="Create a goal to get started."
        actionHref="/goals/new"
        actionLabel="New goal"
      />,
    );

    const link = screen.getByRole('link', { name: 'New goal' });
    expect(link).toBeVisible();
    expect(link).toHaveAttribute('href', '/goals/new');
    unmount();

    render(
      <EmptyState
        title="No goals yet."
        description="Create a goal to get started."
        actionHref="/goals/new"
      />,
    );

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
