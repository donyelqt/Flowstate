'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { signOut, useSession } from '@/auth/client';

type AuthControlsProps = {
  onNavigate?: () => void;
};

export function AuthControls({ onNavigate }: AuthControlsProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState(false);

  if (isPending) {
    return <div className="nav-auth" aria-hidden="true" />;
  }

  const handleSignOut = async () => {
    if (signingOut) {
      return;
    }

    setSigningOut(true);
    setError(false);

    try {
      const { error: signOutError } = await signOut();

      if (signOutError) {
        setError(true);
        setSigningOut(false);
        return;
      }

      setSigningOut(false);
      onNavigate?.();
      router.push('/sign-in');
      router.refresh();
    } catch {
      setError(true);
      setSigningOut(false);
    }
  };

  return (
    <div className="nav-auth">
      {session ? (
        <>
          <span className="nav-user" title={session.user.name}>
            <span className="sr-only">Signed in as </span>
            <span className="nav-user-name">{session.user.name}</span>
          </span>
          <button
            type="button"
            className="nav-signout"
            disabled={signingOut}
            onClick={handleSignOut}
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </button>
          {error ? (
            <span className="nav-auth-error" role="alert">
              Could not sign out. Try again.
            </span>
          ) : null}
        </>
      ) : (
        <>
          <Link className="nav-link" href="/sign-in" onClick={onNavigate}>
            Sign in
          </Link>
          <Link className="btn-primary" href="/sign-up" onClick={onNavigate}>
            Create account
          </Link>
        </>
      )}
    </div>
  );
}
