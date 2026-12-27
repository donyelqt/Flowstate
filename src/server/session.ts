import { cache } from 'react';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { getAuth } from '@/auth/auth';
import { DomainError } from '@/lib/domain';

const getRequestSession = cache(async () => {
  return getAuth().api.getSession({ headers: await headers() });
});

export async function getSessionUser() {
  const session = await getRequestSession();

  return session?.user ?? null;
}

export async function requireUserId(): Promise<string> {
  const user = await getSessionUser();

  if (!user) {
    throw new DomainError('UNAUTHENTICATED', 'Sign in to continue.');
  }

  return user.id;
}

export async function requirePageUserId(): Promise<string> {
  const user = await getSessionUser();

  if (!user) {
    redirect('/sign-in');
  }

  return user.id;
}
