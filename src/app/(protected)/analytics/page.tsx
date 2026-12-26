import type { Metadata } from 'next';
import Link from 'next/link';

import { DashboardStats } from '@/components/DashboardStats';
import { TrendChart } from '@/components/TrendChart';
import { getTodayIsoDate } from '@/lib/dailyPlan';
import { toActionError, type DashboardSummary, type Trends } from '@/lib/domain';
import { analyticsModule } from '@/server/db/adapters/analytics';
import { requirePageUserId } from '@/server/session';

export const metadata: Metadata = {
  title: 'Analytics - Flowstate',
  description: 'Dashboard counts, completion rate, and task trends for the last 7 and 30 days.',
};

export default async function AnalyticsPage() {
  const userId = await requirePageUserId();
  const today = getTodayIsoDate();

  let summary: DashboardSummary;
  let trends: Trends;

  try {
    summary = await analyticsModule.computeDashboard(userId);
    trends = await analyticsModule.computeTrends(userId, today);
  } catch (error) {
    const failure = toActionError(error, 'Could not load analytics. Try again.');

    return (
      <div className="container page">
        <header className="page-head">
          <div>
            <p className="eyebrow">Measure</p>
            <h1>Analytics</h1>
          </div>
        </header>
        <div className="panel error-state" role="alert">
          <h2>Analytics could not load.</h2>
          <p>{failure.message}</p>
          <Link className="btn-primary" href="/analytics">
            Try again
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Measure</p>
          <h1>Analytics</h1>
          <p className="page-lede">
            Goal and task counts, completion rate, and the pace of work over the last 7 and 30
            days.
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn-quiet" href="/overview">
            Back to overview
          </Link>
        </div>
      </header>

      <section aria-labelledby="summary-title">
        <h2 id="summary-title" className="section-title">
          Summary
        </h2>
        <DashboardStats summary={summary} />
      </section>

      <section aria-labelledby="trends-title" className="analytics-trends">
        <h2 id="trends-title" className="section-title">
          Trends
        </h2>
        <TrendChart trends={trends} />
      </section>
    </div>
  );
}
