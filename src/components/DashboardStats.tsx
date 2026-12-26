import { formatCompletionRate } from '@/lib/analytics';
import type { DashboardSummary } from '@/lib/domain';

type DashboardStatsProps = {
  summary: DashboardSummary;
};

export function DashboardStats({ summary }: DashboardStatsProps) {
  const stats = [
    { label: 'Total goals', value: String(summary.totalGoals) },
    { label: 'Total tasks', value: String(summary.totalTasks) },
    { label: 'Completed tasks', value: String(summary.completedTasks) },
    { label: 'Completion rate', value: formatCompletionRate(summary.completionRate) },
  ];

  return (
    <dl className="stats-grid" aria-label="Dashboard summary">
      {stats.map(({ label, value }) => (
        <div className="stat-card" key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
