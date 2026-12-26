import { toNextJsHandler } from 'better-auth/next-js';

import { getAuth } from '@/auth/auth';

const handlers = toNextJsHandler((request) => getAuth().handler(request));

export const { GET, POST } = handlers;

export const dynamic = 'force-dynamic';
