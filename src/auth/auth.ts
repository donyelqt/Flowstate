import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { nextCookies } from 'better-auth/next-js';

import { getDb } from '@/server/db';
import { accounts, sessions, users, verifications } from '@/server/db/schema';

const baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000';
const trustedOrigins = [baseURL, 'http://localhost:3000', 'http://127.0.0.1:3000'];

export function createAuth() {
  return betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL,
    trustedOrigins: Array.from(new Set(trustedOrigins)),
    database: drizzleAdapter(getDb(), {
      provider: 'pg',
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
    },
    rateLimit: {
      customRules: {
        '/sign-in/email': { window: 60, max: 50 },
        '/sign-up/email': { window: 60, max: 50 },
        '/change-password': { window: 60, max: 50 },
        '/change-email': { window: 60, max: 50 },
      },
    },
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as unknown as { flowstateAuth?: Auth };

export function getAuth(): Auth {
  if (!globalForAuth.flowstateAuth) {
    globalForAuth.flowstateAuth = createAuth();
  }

  return globalForAuth.flowstateAuth;
}
