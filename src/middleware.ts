import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL('/sign-in', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/overview',
    '/overview/:path*',
    '/goals',
    '/goals/:path*',
    '/tasks',
    '/tasks/:path*',
    '/daily',
    '/daily/:path*',
    '/focus',
    '/focus/:path*',
    '/analytics',
    '/analytics/:path*',
  ],
};
