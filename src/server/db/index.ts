import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

import * as schema from './schema';

export type Database = PostgresJsDatabase<typeof schema>;

export function createDb(connectionString: string): Database {
  const client = postgres(connectionString, { prepare: false });

  return drizzle(client, { schema });
}

const globalForDb = globalThis as unknown as { flowstateDb?: Database };

export function getDb(): Database {
  if (!globalForDb.flowstateDb) {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('Missing DATABASE_URL environment variable.');
    }

    globalForDb.flowstateDb = createDb(connectionString);
  }

  return globalForDb.flowstateDb;
}
