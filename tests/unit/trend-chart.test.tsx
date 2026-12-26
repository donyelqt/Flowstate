import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('recharts', async () => {
  const React = await import('react');
  const Chart = ({ children }: { children?: ReactNode }) =>
    React.createElement('div', { 'data-testid': 'recharts-chart' }, children);
  const Container = ({ children }: { children?: ReactNode }) =>
    React.createElement(React.Fragment, null, children);
  const Line = ({ name }: { name?: string }) =>
    React.createElement('span', { 'data-testid': 'recharts-line' }, name);
  const Empty = () => null;

  return {
    CartesianGrid: Empty,
    Legend: Empty,
    Line,
    LineChart: Chart,
    ResponsiveContainer: Container,
    Tooltip: Empty,
    XAxis: Empty,
    YAxis: Empty,
  };
});

import { TrendChart } from '@/components/TrendChart';

const trends = {
  last7: [
    { date: '2026-12-24', created: 1, completed: 0 },
    { date: '2026-12-25', created: 2, completed: 1 },
  ],
  last30: [
    { date: '2026-12-01', created: 3, completed: 2 },
    { date: '2026-12-25', created: 2, completed: 1 },
    { date: '2026-12-26', created: 1, completed: 1 },
  ],
};

describe('TrendChart', () => {
  it('renders both trend windows with summaries and accessible tables', () => {
    render(<TrendChart trends={trends} />);

    expect(screen.getByRole('heading', { name: 'Last 7 days' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Last 30 days' })).toBeVisible();
    expect(screen.getByText('3 created, 1 completed')).toBeVisible();
    expect(screen.getByText('6 created, 4 completed')).toBeVisible();
    expect(screen.getAllByTestId('recharts-chart')).toHaveLength(2);
    expect(screen.getAllByTestId('recharts-line')).toHaveLength(4);

    const table7 = screen.getByRole('table', { name: 'Last 7 days' });
    expect(within(table7).getByRole('rowheader', { name: '2026-12-24' })).toBeVisible();
    const rows7 = within(table7).getAllByRole('row');
    expect(rows7).toHaveLength(3);
    expect(within(rows7[2]).getByText('2')).toBeVisible();
    expect(within(rows7[2]).getByText('1')).toBeVisible();

    const table30 = screen.getByRole('table', { name: 'Last 30 days' });
    expect(within(table30).getAllByRole('row')).toHaveLength(4);
    expect(within(table30).getByRole('rowheader', { name: '2026-12-26' })).toBeVisible();
  });

  it('renders zero summaries for empty trend arrays', () => {
    render(<TrendChart trends={{ last7: [], last30: [] }} />);

    expect(screen.getAllByText('0 created, 0 completed')).toHaveLength(2);
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });
});
