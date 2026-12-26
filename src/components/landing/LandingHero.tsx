import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';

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

        <div
          className="landing-wall"
          role="group"
          aria-label="Real product captures from the signed-in demo"
        >
          <figure className="wall-capture wall-capture-wide">
            <Image
              src="/screenshots/overview.png"
              alt="Flowstate Overview in the signed-in demo, showing five tasks due today and the glossary for goals, milestones, tasks, and the daily plan."
              width={1180}
              height={900}
              priority
            />
            <figcaption>Overview</figcaption>
          </figure>
          <figure className="wall-capture">
            <Image
              src="/screenshots/goals.png"
              alt="Flowstate Goals in the signed-in demo, showing active goals and status filters."
              width={1180}
              height={900}
              loading="lazy"
            />
            <figcaption>Goals</figcaption>
          </figure>
          <figure className="wall-capture">
            <Image
              src="/screenshots/tasks.png"
              alt="Flowstate Tasks in the signed-in demo, showing tasks with priorities and due dates."
              width={1180}
              height={900}
              loading="lazy"
            />
            <figcaption>Tasks</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
