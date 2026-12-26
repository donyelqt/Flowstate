'use client';

import Link from 'next/link';

type ProtectedErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ProtectedError({ reset }: ProtectedErrorProps) {
  return (
    <div className="container page">
      <div className="panel error-state" role="alert">
        <p className="eyebrow">Error</p>
        <h1>Something went wrong.</h1>
        <p>This view could not load. Try again, or return to the overview.</p>
        <div className="form-actions">
          <button className="btn-primary" type="button" onClick={reset}>
            Try again
          </button>
          <Link className="btn-quiet" href="/overview">
            Back to overview
          </Link>
        </div>
      </div>
    </div>
  );
}
