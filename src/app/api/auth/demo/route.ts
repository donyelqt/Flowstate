import { NextResponse, type NextRequest } from 'next/server';

import { getAuth } from '@/auth/auth';
import {
  ensureDemoAccount,
  ensureDemoData,
} from '@/server/db/seed';

export const dynamic = 'force-dynamic';

function redirect(path: string): NextResponse {
  const response = new NextResponse(null, { status: 303 });
  response.headers.set('location', path);
  return response;
}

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

    const response = redirect('/overview');

    for (const cookie of headers.getSetCookie()) {
      response.headers.append('set-cookie', cookie);
    }

    return response;
  } catch (error) {
    console.error('Demo sign-in failed', error);
    return redirect('/sign-in?demo=error');
  }
}