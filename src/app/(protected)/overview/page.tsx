import type { Metadata } from 'next';
import Link from 'next/link';

const pieces = [
  {
    term: 'Goal',
    detail: 'An outcome with a deadline.',
  },
  {
    term: 'Milestone',
    detail: 'A checkpoint toward a goal, marked off in order.',
  },
  {
    term: 'Task',
    detail: 'Work under a goal, with a priority and an optional due date.',
  },
  {
    term: 'Daily plan',
    detail: 'Unfinished tasks due today or earlier, ordered by priority.',
  },
] as const;

export const metadata: Metadata = {
  title: 'Overview · Flowstate',
  description: "See today's work and how goals, milestones, and tasks fit together.",
};

export default function OverviewPage() {
  return (
    <div className="container overview">
      <header className="overview-head">
        <h1>Flowstate</h1>
        <p className="overview-lede">Turn goals into milestones, tasks, and a daily plan.</p>
      </header>

      <div className="panels overview-surface">
        <section className="today-pane" aria-labelledby="today-title">
          <h2 id="today-title">Today</h2>
          <p className="reading">0 due today</p>
          <div className="today-empty">
            <h3>Your day is clear.</h3>
            <p>Unfinished tasks due today or earlier collect here, in priority order.</p>
            <Link className="btn-primary" href="/goals">
              Create a goal
            </Link>
          </div>
        </section>

        <section className="guide-pane" aria-labelledby="guide-title">
          <h2 id="guide-title">How the pieces fit</h2>
          <dl className="glossary">
            {pieces.map(({ term, detail }) => (
              <div className="glossary-row" key={term}>
                <dt>{term}</dt>
                <dd>{detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
