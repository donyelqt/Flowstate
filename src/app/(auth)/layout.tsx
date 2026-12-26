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
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M4 19 12 4l8 15" />
              <path d="M8 14h8" />
            </svg>
          </span>
          <span>Flowstate</span>
        </Link>
        <Link className="auth-home" href="/">
          Back to site
        </Link>
      </header>
      <main id="main" className="auth-main">
        {children}
      </main>
    </div>
  );
}
