'use client';

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { TrendPoint, Trends } from '@/lib/domain';

type TrendChartProps = {
  trends: Trends;
};

type TrendSeriesProps = {
  title: string;
  points: TrendPoint[];
};

function formatTick(date: string): string {
  return date.slice(5);
}

function summarize(points: TrendPoint[]) {
  return points.reduce(
    (totals, point) => ({
      created: totals.created + point.created,
      completed: totals.completed + point.completed,
    }),
    { created: 0, completed: 0 },
  );
}

function TrendSeries({ title, points }: TrendSeriesProps) {
  const totals = summarize(points);

  return (
    <section className="chart-panel" aria-labelledby={`trend-${title.replace(/\s+/g, '-').toLowerCase()}`}>
      <div className="chart-head">
        <h2 id={`trend-${title.replace(/\s+/g, '-').toLowerCase()}`}>{title}</h2>
        <p className="chart-summary">
          {totals.created} created, {totals.completed} completed
        </p>
      </div>
      <div className="chart-frame">
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={points} margin={{ top: 8, right: 12, bottom: 0, left: -20 }}>
            <CartesianGrid stroke="var(--color-rule)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={formatTick}
              tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
              stroke="var(--color-rule)"
              minTickGap={20}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: 'var(--color-muted)', fontSize: 12 }}
              stroke="var(--color-rule)"
            />
            <Tooltip
              contentStyle={{
                background: 'var(--color-paper-3)',
                border: '1px solid var(--color-rule-2)',
                borderRadius: '10px',
                color: 'var(--color-ink)',
              }}
              labelStyle={{ color: 'var(--color-ink-2)' }}
            />
            <Legend
              wrapperStyle={{ fontSize: 12 }}
              formatter={(value) => (
                <span style={{ color: 'var(--color-ink-2)' }}>{value}</span>
              )}
            />
            <Line
              type="monotone"
              dataKey="created"
              name="Created"
              stroke="var(--color-cool)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="completed"
              name="Completed"
              stroke="var(--color-accent)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Created</th>
            <th scope="col">Completed</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.date}>
              <th scope="row">{point.date}</th>
              <td>{point.created}</td>
              <td>{point.completed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function TrendChart({ trends }: TrendChartProps) {
  return (
    <div className="charts">
      <TrendSeries title="Last 7 days" points={trends.last7} />
      <TrendSeries title="Last 30 days" points={trends.last30} />
    </div>
  );
}
