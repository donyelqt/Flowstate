import Link from 'next/link';

export function LandingFooter() {
  return (
    <footer className="landing-footer">
      <div className="container landing-footer-inner">
        <div className="landing-footer-brand">
          <p className="landing-footer-name">Flowstate</p>
          <p>A personal execution system for goals, milestones, tasks, and daily plans.</p>
        </div>
        <nav className="landing-footer-links" aria-label="Account">
          <Link href="/sign-in">Sign in</Link>
          <Link href="/sign-up">Create account</Link>
        </nav>
      </div>
    </footer>
  );
}
