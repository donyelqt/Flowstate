import { NextResponse, type NextRequest } from 'next/server';

import { getAuth } from '@/auth/auth';
import {
  ensureDemoAccount,
  ensureDemoData,
} from '@/server/db/seed';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const account = await ensureDemoAccount();
    await ensureDemoData(account.userId);

    const { headers } = await getAuth().api.signInEmail({
      body: {
        email: account.email,
        password: account.password,
      },
      headers: request.headers,
      returnHeaders: true,
    });

    const response = NextResponse.redirect(new URL('/overview', request.url), 303);

    for (const cookie of headers.getSetCookie()) {
      response.headers.append('set-cookie', cookie);
    }

    return response;
  } catch (error) {
    console.error('Demo sign-in failed', error);
    return NextResponse.redirect(new URL('/sign-in?demo=error', request.url), 303);
  }
}