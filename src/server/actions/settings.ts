'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';

import { getAuth } from '@/auth/auth';
import { runApi } from '@/lib/api';
import { DomainError, type ActionResult } from '@/lib/domain';

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name.').max(80),
});

export async function updateProfileAction(input: {
  name: unknown;
}): Promise<ActionResult<{ name: string; email: string }>> {
  return runApi(async () => {
    const parsed = profileSchema.safeParse(input);

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};

      for (const issue of parsed.error.issues) {
        const field = issue.path[0];

        if (typeof field === 'string') {
          fieldErrors[field] = issue.message;
        }
      }

      throw new DomainError('VALIDATION_ERROR', 'Check the highlighted fields.', fieldErrors);
    }

    const headersList = await headers();
    const session = await getAuth().api.getSession({ headers: headersList });

    if (!session?.user) {
      throw new DomainError('UNAUTHENTICATED', 'Sign in again to continue.');
    }

    const result = await getAuth().api.updateUser({
      body: { name: parsed.data.name },
      headers: headersList,
    });

    if (!result?.status) {
      throw new DomainError('VALIDATION_ERROR', 'Could not update your profile.');
    }

    revalidatePath('/settings');

    return { name: parsed.data.name, email: session.user.email };
  }, 'Could not update your profile.');
}
