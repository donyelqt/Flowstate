import Link from 'next/link';

import { DemoButton } from '@/components/auth/DemoButton';

export function LandingClose() {
  return (
    <section className="landing-close" id="start" aria-labelledby="landing-close-title">
      <div className="landing-workflow-inner">
        <div className="landing-close-grid">
          <div className="landing-close-copy">
            <h2 id="landing-close-title">Start with one goal.</h2>
            <div className="landing-close-copy-text" data-reveal-group>
              <p className="landing-close-lede" data-reveal-item>
                Create an account and set the first outcome. Or open the demo and follow a day that
                is already filled in.
              </p>
              <div className="landing-close-actions" data-reveal-item>
                <Link className="btn-primary landing-close-btn" href="/sign-up">
                  Create account
                </Link>
                <DemoButton label="Open demo" />
                <Link className="landing-close-signin" href="/sign-in">
                  Sign in
                </Link>
              </div>
            </div>
          </div>

          <figure className="landing-close-note" data-reveal>
            <span className="landing-close-tape" aria-hidden="true" />
            <p className="landing-mono">Demo workspace</p>
            <p className="landing-close-note-body">
              Includes a goal, milestones, tasks, and a day&apos;s plan.
            </p>
            <p className="landing-close-note-foot">Seeded with data. No account setup.</p>
          </figure>
        </div>
      </div>
    </section>
  );
}
