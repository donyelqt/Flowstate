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
    <div className="container auth">
      <div className="auth-layout">
        <header className="auth-intro">
          <h1>Sign in</h1>
          <p className="auth-lede">
            Pick up your goals, milestones, and today&apos;s plan where you left off.
          </p>
        </header>
        <section className="auth-panel" aria-label="Sign in form">
          <SignInForm />
          <DemoButton />
          <p className="auth-switch">
            New to Flowstate? <Link href="/sign-up">Create an account</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
