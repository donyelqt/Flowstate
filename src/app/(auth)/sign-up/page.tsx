import type { Metadata } from 'next';
import Link from 'next/link';

import { DemoButton } from '@/components/auth/DemoButton';
import { SignUpForm } from '@/components/auth/SignUpForm';

export const metadata: Metadata = {
  title: 'Create account - Flowstate',
  description: 'Create a Flowstate account to plan goals, milestones, tasks, and daily work.',
};

export default function SignUpPage() {
  return (
    <div className="auth-wall">
      <div className="auth-intro">
        <span className="auth-tape" aria-hidden="true" />
        <p className="auth-mono">Start here</p>
        <h1>Start your first chain.</h1>
        <p className="auth-lede">
          Set a goal, break it into milestones, and keep today&apos;s work in view.
        </p>
        <ol className="auth-chain" aria-label="From goal to today">
          <li>
            Goal <i aria-hidden="true" />
          </li>
          <li>
            Milestone <i aria-hidden="true" />
          </li>
          <li>
            Today <i aria-hidden="true" />
          </li>
        </ol>
      </div>

      <section className="auth-panel" aria-label="Create account form">
        <span className="auth-tape auth-tape-right" aria-hidden="true" />
        <p className="auth-panel-label">Create account</p>
        <SignUpForm />
        <DemoButton />
        <p className="auth-switch">
          Already have an account? <Link href="/sign-in">Sign in</Link>
        </p>
      </section>
    </div>
  );
}
