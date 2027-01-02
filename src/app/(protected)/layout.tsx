import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';

import { AppShell } from '@/components/AppShell';
import { focusModule } from '@/server/db/adapters/focus';
import { getSessionUser } from '@/server/session';

export const dynamic = 'force-dynamic';

type ProtectedLayoutProps = {
  children: ReactNode;
};

export default async function ProtectedLayout({ children }: ProtectedLayoutProps) {
  const user = await getSessionUser();

  if (!user) {
    redirect('/sign-in');
  }

  const activeFocusSession = await focusModule.getActiveFocusSession(user.id).catch(() => null);

  return (
    <AppShell userName={user.name} userEmail={user.email} focusLocked={activeFocusSession !== null}>
      {children}
    </AppShell>
  );
}
