import Link from 'next/link';
import type { ReactNode } from 'react';

type LandingHeroProps = {
  children?: ReactNode;
};

const milestones = [
  {
    index: '01',
    title: 'Choose the case studies',
    state: 'Done',
    tone: 'done',
  },
  {
    index: '02',
    title: 'Write and design each story',
    state: 'In progress',
    tone: 'on',
  },
  {
    index: '03',
    title: 'Publish and share the site',
    state: 'Not started',
    tone: 'off',
  },
] as const;

const todayTasks = [
  {
    title: 'Outline the portfolio case study',
    priority: 'High',
    priorityTone: 'high',
    due: 'Due Today',
    status: 'Open',
  },
  {
    title: 'Collect project screenshots',
    priority: 'Medium',
    priorityTone: '',
    due: 'Due Today',
    status: 'Open',
  },
  {
    title: 'Draft the about page',
    priority: 'Low',
    priorityTone: '',
    due: 'Due Yesterday',
    status: 'Open',
  },
] as const;

export function LandingHero({ children }: LandingHeroProps) {
  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-wall-stage">
        <div className="landing-copy">
          <p className="landing-kicker">Personal execution system</p>
          <h1 id="landing-title">
            Turn goals into
            <br />
            milestones, tasks,
            <br />
            and a <em>daily plan.</em>
          </h1>
          <p className="landing-lede">
            Flowstate keeps one traceable chain from goal to milestone to task to daily plan.
          </p>
          <div className="landing-actions">
            <Link className="btn-primary landing-btn landing-btn-primary" href="/sign-up">
              Create account
            </Link>
            {children}
            <Link className="landing-signin" href="/sign-in">
              Sign in
            </Link>
          </div>
        </div>

        <article className="landing-goal" aria-label="Goal: Launch a personal portfolio">
          <span className="landing-tape" aria-hidden="true" />
          <div className="landing-goal-head">
            <span className="landing-mono">Goal</span>
            <span className="landing-status">
              <i aria-hidden="true" />
              Active
            </span>
          </div>
          <h2>
            Launch a personal
            <br />
            portfolio
          </h2>
          <p className="landing-goal-desc">Publish three case studies and a clear contact path.</p>
          <div className="landing-rule" />
          <div className="landing-segments" aria-hidden="true">
            <i className="is-fill" />
            <i />
            <i />
          </div>
          <p className="landing-progress">
            <strong>1 of 3</strong> milestones done
          </p>
          <p className="landing-deadline">Deadline: in 30 days</p>
        </article>

        <div className="landing-stack">
          <p className="landing-stack-label">Milestones: 1 of 3 done</p>
          {milestones.map((milestone) => (
            <div className={`landing-tab landing-tab-${milestone.tone}`} key={milestone.index}>
              <span className="landing-tab-num">{milestone.index}</span>
              <h3>{milestone.title}</h3>
              <p className="landing-tab-state">
                <i aria-hidden="true" />
                {milestone.state}
              </p>
            </div>
          ))}
        </div>

        <section className="landing-today" aria-label="Sample daily plan">
          <div className="landing-today-card">
            <p className="landing-mono">Sample daily plan</p>
            <div>
              <p className="landing-datum">
                <strong>0</strong>
                <span>/ 3</span>
              </p>
              <p className="landing-today-cap">tasks done today</p>
            </div>
          </div>
          <ul className="landing-tasks">
            {todayTasks.map((task) => (
              <li className="landing-task" key={task.title}>
                <div className="landing-trow">
                  <span className="landing-check" aria-hidden="true" />
                  <span className={`landing-prio ${task.priorityTone}`}>{task.priority}</span>
                </div>
                <h3>{task.title}</h3>
                <p className="landing-meta">
                  <span>{task.due}</span>
                  <span className="landing-open">{task.status}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>

        <svg
          className="landing-thread"
          viewBox="0 0 1440 900"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          <polyline
            points="1055,114 1363,140 1364,311 1358,597 82,597"
            fill="none"
            stroke="rgba(23,33,38,.2)"
            strokeWidth="4"
            transform="translate(0 2.5)"
          />
          <polyline
            points="1055,114 1363,140 1364,311 1358,597 82,597"
            fill="none"
            stroke="#0E7490"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <g fill="#F2F3F1" stroke="#0E7490" strokeWidth="2.5">
            <circle cx="533" cy="597" r="5.5" />
            <circle cx="870" cy="597" r="5.5" />
            <circle cx="1207" cy="597" r="5.5" />
          </g>
          <g fill="#0E7490" stroke="#172126" strokeWidth="1.5">
            <circle cx="1055" cy="114" r="6.5" />
            <circle cx="1363" cy="140" r="6.5" />
            <circle cx="1364" cy="311" r="6.5" />
            <circle cx="1358" cy="597" r="6.5" />
            <circle cx="82" cy="597" r="6.5" />
          </g>
          <g fill="#E7E2D6">
            <circle cx="1055" cy="114" r="2" />
            <circle cx="1363" cy="140" r="2" />
            <circle cx="1364" cy="311" r="2" />
            <circle cx="1358" cy="597" r="2" />
            <circle cx="82" cy="597" r="2" />
          </g>
        </svg>

        <div className="landing-next">
          <p className="landing-next-title">
            <b>Next</b>
            <i aria-hidden="true" />
            One chain from goal to today.
          </p>
          <div className="landing-next-right">
            <p className="landing-pieces">Goal, Milestone, Task, Daily plan</p>
            <span className="landing-down" aria-hidden="true">
              ↓
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
