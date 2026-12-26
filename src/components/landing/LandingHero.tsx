import Link from 'next/link';
import type { ReactNode } from 'react';

const samplePlan = [
  {
    title: 'Draft portfolio case study',
    priority: 'High',
    due: 'Today',
  },
  {
    title: 'Outline this week’s runs',
    priority: 'Medium',
    due: 'Today',
  },
  {
    title: 'Gather project screenshots',
    priority: 'Low',
    due: 'Today',
  },
] as const;

type LandingHeroProps = {
  children?: ReactNode;
};

export function LandingHero({ children }: LandingHeroProps) {
  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="container landing-hero-grid">
        <div className="landing-hero-copy">
          <h1 id="landing-title">Flowstate</h1>
          <p className="landing-lede">Turn goals into milestones, tasks, and a daily plan.</p>
          <div className="landing-actions">
            <Link className="btn-primary landing-cta" href="/sign-up">
              Create account
            </Link>
            {children}
            <Link className="btn-secondary landing-cta" href="/sign-in">
              Sign in
            </Link>
          </div>
        </div>

        <aside className="landing-sheet" aria-label="Sample daily plan">
          <header className="landing-sheet-head">
            <p>Sample daily plan</p>
            <p>Ordered by priority</p>
          </header>
          <ul className="landing-sheet-list">
            {samplePlan.map((task) => (
              <li className="landing-sheet-row" key={task.title}>
                <span className="landing-sheet-check" aria-hidden="true" />
                <span className="landing-sheet-title">{task.title}</span>
                <span className="landing-sheet-meta">
                  {task.priority}
                  <span aria-hidden="true"> / </span>
                  {task.due}
                </span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}
