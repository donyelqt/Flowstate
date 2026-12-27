import Link from 'next/link';
import type { ReactNode } from 'react';

type AuthLayoutProps = {
  children: ReactNode;
};

export default function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="auth-shell">
      <header className="auth-header">
        <Link className="auth-brand" href="/">
          Flowstate
        </Link>
        <Link className="auth-home" href="/">
          Back to home
        </Link>
      </header>
      <main id="main" className="auth-main">
        {children}
      </main>
    </div>
  );
}
