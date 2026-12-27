import type { Metadata } from 'next';
import Link from 'next/link';

import { DemoButton } from '@/components/auth/DemoButton';
import { SignInForm } from '@/components/auth/SignInForm';

export const metadata: Metadata = {
  title: 'Sign in - Flowstate',
  description: 'Sign in to your Flowstate account.',
};

export default function SignInPage() {
  return (
    <div className="auth-wall">
      <div className="auth-intro">
        <span className="auth-tape" aria-hidden="true" />
        <p className="auth-mono">Your workspace</p>
        <h1>Welcome back.</h1>
        <p className="auth-lede">
          Pick up your goals, milestones, and today&apos;s plan where you left off.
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

      <section className="auth-panel" aria-label="Sign in form">
        <span className="auth-tape auth-tape-right" aria-hidden="true" />
        <p className="auth-panel-label">Sign in</p>
        <SignInForm />
        <DemoButton />
        <p className="auth-switch">
          New to Flowstate? <Link href="/sign-up">Create an account</Link>
        </p>
      </section>
    </div>
  );
}
