import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DashboardStats } from '@/components/DashboardStats';

describe('DashboardStats', () => {
  it('renders goal and task counts with the formatted completion rate', () => {
    render(
      <DashboardStats
        summary={{
          totalGoals: 4,
          totalTasks: 10,
          completedTasks: 5,
          completionRate: 0.5,
        }}
      />,
    );

    expect(screen.getByLabelText('Dashboard summary')).toBeVisible();
    expect(screen.getByText('Total goals')).toBeVisible();
    expect(screen.getByText('4')).toBeVisible();
    expect(screen.getByText('Total tasks')).toBeVisible();
    expect(screen.getByText('10')).toBeVisible();
    expect(screen.getByText('Completed tasks')).toBeVisible();
    expect(screen.getByText('5')).toBeVisible();
    expect(screen.getByText('Completion rate')).toBeVisible();
    expect(screen.getByText('50%')).toBeVisible();
  });

  it('rounds and clamps the completion rate and handles zero tasks', () => {
    const { unmount } = render(
      <DashboardStats
        summary={{
          totalGoals: 0,
          totalTasks: 3,
          completedTasks: 2,
          completionRate: 0.666,
        }}
      />,
    );
    expect(screen.getByText('67%')).toBeVisible();
    unmount();

    render(
      <DashboardStats
        summary={{
          totalGoals: 1,
          totalTasks: 0,
          completedTasks: 0,
          completionRate: 0,
        }}
      />,
    );
    expect(screen.getByText('0%')).toBeVisible();
  });
});
