import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { ThemePreference } from '@/components/ThemePreference';
import { getSessionUser } from '@/server/session';

export const metadata: Metadata = {
  title: 'Settings - Flowstate',
  description: 'Account details and appearance preferences.',
};

export default async function SettingsPage() {
  const user = await getSessionUser();

  if (!user) {
    redirect('/sign-in');
  }

  return (
    <div className="page">
      <header className="page-head">
        <h1>Settings</h1>
        <p>Account details and appearance preferences.</p>
      </header>
      <div className="panels">
        <section className="guide-pane" aria-labelledby="account-title">
          <h2 id="account-title">Account</h2>
          <dl className="glossary">
            <div className="glossary-row">
              <dt>Name</dt>
              <dd>{user.name}</dd>
            </div>
            <div className="glossary-row">
              <dt>Email</dt>
              <dd>{user.email}</dd>
            </div>
          </dl>
          <Link className="btn-quiet" href="/overview">
            Back to overview
          </Link>
        </section>
        <section className="guide-pane" aria-labelledby="appearance-title">
          <h2 id="appearance-title">Appearance</h2>
          <ThemePreference />
        </section>
      </div>
    </div>
  );
}
