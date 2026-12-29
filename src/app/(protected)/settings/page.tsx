import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { SettingsIndex } from '@/components/SettingsIndex';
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
        <div>
          <h1>Settings</h1>
          <p className="page-lede">Your account and the look of your workspace.</p>
        </div>
      </header>
      <SettingsIndex name={user.name} email={user.email} />
    </div>
  );
}
