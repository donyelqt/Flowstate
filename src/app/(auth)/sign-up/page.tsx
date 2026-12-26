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
    <div className="container auth">
      <div className="auth-layout">
        <header className="auth-intro">
          <h1>Create your account</h1>
          <p className="auth-lede">
            Set up goals, break them into milestones, and keep today&apos;s work in view.
          </p>
        </header>
        <section className="auth-panel" aria-label="Create account form">
          <SignUpForm />
          <DemoButton />
          <p className="auth-switch">
            Already have an account? <Link href="/sign-in">Sign in</Link>
          </p>
        </section>
      </div>
    </div>
  );
}
