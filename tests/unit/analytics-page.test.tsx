import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { computeDashboardAndTrendsMock, trendChartMock } = vi.hoisted(() => ({
  computeDashboardAndTrendsMock: vi.fn(),
  trendChartMock: vi.fn(),
}));

vi.mock('@/server/session', () => ({
  requirePageUserId: vi.fn().mockResolvedValue('user-1'),
}));

vi.mock('@/lib/dailyPlan', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/dailyPlan')>();

  return {
    ...actual,
    getTodayIsoDate: () => '2026-12-26',
  };
});

vi.mock('@/server/db/adapters/analytics', () => ({
  analyticsModule: {
    computeDashboardAndTrends: computeDashboardAndTrendsMock,
  },
}));

vi.mock('@/components/TrendChart', () => ({
  TrendChart: (props: { trends: unknown }) => {
    trendChartMock(props);
    return <div data-testid="trend-chart" />;
  },
}));

import AnalyticsPage from '@/app/(protected)/analytics/page';

const summary = {
  totalGoals: 3,
  totalTasks: 8,
  completedTasks: 6,
  completionRate: 0.75,
};

const trends = {
  last7: [{ date: '2026-12-26', created: 1, completed: 1 }],
  last30: [{ date: '2026-12-26', created: 1, completed: 1 }],
};

describe('AnalyticsPage', () => {
  beforeEach(() => {
    computeDashboardAndTrendsMock.mockReset();
    trendChartMock.mockClear();
  });

  it('renders dashboard stats and passes trends to the chart', async () => {
    computeDashboardAndTrendsMock.mockResolvedValue({ summary, trends });

    render(await AnalyticsPage());

    expect(computeDashboardAndTrendsMock).toHaveBeenCalledWith('user-1', '2026-12-26');
    expect(screen.getByRole('heading', { level: 1, name: 'Analytics' })).toBeVisible();
    expect(screen.getByText('75%')).toBeVisible();
    expect(screen.getByText('Total goals')).toBeVisible();
    expect(screen.getByText('Completed tasks')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to overview' })).toHaveAttribute(
      'href',
      '/overview',
    );
    expect(trendChartMock).toHaveBeenCalledWith({ trends });
  });

  it('shows an error state when analytics fail to load', async () => {
    computeDashboardAndTrendsMock.mockRejectedValue(new Error('database offline'));

    render(await AnalyticsPage());

    expect(screen.getByRole('heading', { name: 'Analytics could not load.' })).toBeVisible();
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load analytics. Try again.');
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/analytics');
    expect(trendChartMock).not.toHaveBeenCalled();
  });
});
