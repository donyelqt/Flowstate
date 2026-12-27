import { createHash, randomUUID } from 'node:crypto';

import { hashPassword } from 'better-auth/crypto';
import { and, eq } from 'drizzle-orm';

import { buildDemoDataset, getDemoResetIntervalMs, shouldResetDemoData } from '@/lib/demo';
import { getDb, type Database } from '@/server/db';
import { accounts, goals, milestones, tasks, users, verifications } from '@/server/db/schema';

export const DEMO_RESET_IDENTIFIER = 'flowstate-demo-reset';
export const DEMO_RESET_ID = 'flowstate-demo-reset';
const DEMO_PASSWORD_FINGERPRINT_IDENTIFIER = 'flowstate-demo-password';
const DEMO_PASSWORD_FINGERPRINT_ID = 'flowstate-demo-password';

export type DemoCredentials = {
  email: string;
  name: string;
  password: string;
};

export type DemoAccount = DemoCredentials & {
  userId: string;
};

const DEFAULT_DEMO_EMAIL = 'demo@flowstate.app';
const DEFAULT_DEMO_NAME = 'Flowstate Demo';
const DEFAULT_DEMO_PASSWORD = 'FlowstateDemo123!';
const MARKER_TTL_MS = 100 * 365 * 24 * 60 * 60 * 1000;

export function getDemoCredentials(env: NodeJS.ProcessEnv = process.env): DemoCredentials {
  const email = (env.DEMO_EMAIL?.trim() || DEFAULT_DEMO_EMAIL).toLowerCase();
  const name = env.DEMO_NAME?.trim() || DEFAULT_DEMO_NAME;
  const password = env.DEMO_PASSWORD?.trim() || DEFAULT_DEMO_PASSWORD;

  if (password.length < 8) {
    throw new Error('DEMO_PASSWORD must be at least 8 characters.');
  }

  return { email, name, password };
}

async function findUser(db: Database, email: string) {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      emailVerified: users.emailVerified,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  return user;
}

function demoPasswordFingerprint(password: string) {
  return createHash('sha256').update(password).digest('hex');
}

async function readPasswordFingerprint(db: Database): Promise<string | null> {
  const [marker] = await db
    .select({ value: verifications.value })
    .from(verifications)
    .where(eq(verifications.identifier, DEMO_PASSWORD_FINGERPRINT_IDENTIFIER))
    .limit(1);

  return marker?.value ?? null;
}

async function writePasswordFingerprint(db: Database, value: string, now: Date) {
  if ((await readPasswordFingerprint(db)) === value) {
    return;
  }

  await db
    .insert(verifications)
    .values({
      id: DEMO_PASSWORD_FINGERPRINT_ID,
      identifier: DEMO_PASSWORD_FINGERPRINT_IDENTIFIER,
      value,
      expiresAt: new Date(now.getTime() + MARKER_TTL_MS),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: verifications.identifier,
      set: { value, updatedAt: now },
    });
}

export async function ensureDemoAccount(
  db: Database = getDb(),
  now: Date = new Date(),
): Promise<DemoAccount> {
  const credentials = getDemoCredentials();
  const existing = await findUser(db, credentials.email);
  let userId: string;

  if (existing) {
    if (existing.name !== credentials.name || !existing.emailVerified) {
      await db
        .update(users)
        .set({
          name: credentials.name,
          emailVerified: true,
          updatedAt: now,
        })
        .where(eq(users.id, existing.id));
    }

    userId = existing.id;
  } else {
    const [created] = await db
      .insert(users)
      .values({
        id: randomUUID(),
        email: credentials.email,
        name: credentials.name,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: users.id });

    if (!created) {
      throw new Error('Demo account could not be created.');
    }

    userId = created.id;
  }

  const [account] = await db
    .select({ id: accounts.id, password: accounts.password })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.providerId, 'credential')))
    .limit(1);

  if (account) {
    const fingerprint = account.password ? demoPasswordFingerprint(credentials.password) : null;

    if (account.password && (await readPasswordFingerprint(db)) === fingerprint) {
      return { ...credentials, userId };
    }

    const passwordHash = await hashPassword(credentials.password);

    await db
      .update(accounts)
      .set({ password: passwordHash, updatedAt: now })
      .where(eq(accounts.id, account.id));

    await writePasswordFingerprint(
      db,
      fingerprint ?? demoPasswordFingerprint(credentials.password),
      now,
    );

    return { ...credentials, userId };
  }

  const passwordHash = await hashPassword(credentials.password);

  await db.insert(accounts).values({
    id: randomUUID(),
    accountId: userId,
    providerId: 'credential',
    userId,
    password: passwordHash,
    createdAt: now,
    updatedAt: now,
  });

  await writePasswordFingerprint(db, demoPasswordFingerprint(credentials.password), now);

  return { ...credentials, userId };
}

export type DemoResetResult = {
  reset: boolean;
};

async function readLastResetAt(db: Database): Promise<Date | null> {
  const [marker] = await db
    .select({ value: verifications.value })
    .from(verifications)
    .where(eq(verifications.identifier, DEMO_RESET_IDENTIFIER))
    .limit(1);

  return marker ? new Date(marker.value) : null;
}

export async function resetDemoData(
  userId: string,
  now: Date = new Date(),
  db: Database = getDb(),
): Promise<void> {
  const dataset = buildDemoDataset(now);

  await db.transaction(async (tx) => {
    await tx.delete(goals).where(eq(goals.userId, userId));

    for (const goal of dataset) {
      const [insertedGoal] = await tx
        .insert(goals)
        .values({
          userId,
          title: goal.title,
          description: goal.description,
          deadline: goal.deadline,
          status: goal.status,
          createdAt: now,
        })
        .returning({ id: goals.id });

      if (!insertedGoal) {
        throw new Error('Could not create demo goal.');
      }

      const milestoneIds: (string | null)[] = [];

      for (const milestone of goal.milestones) {
        const [insertedMilestone] = await tx
          .insert(milestones)
          .values({
            goalId: insertedGoal.id,
            title: milestone.title,
            order: milestone.order,
            isComplete: milestone.isComplete,
          })
          .returning({ id: milestones.id });

        milestoneIds.push(insertedMilestone?.id ?? null);
      }

      for (const task of goal.tasks) {
        await tx.insert(tasks).values({
          goalId: insertedGoal.id,
          milestoneId:
            task.milestoneIndex === null ? null : (milestoneIds[task.milestoneIndex] ?? null),
          title: task.title,
          description: task.description,
          priority: task.priority,
          dueDate: task.dueDate,
          isComplete: task.isComplete,
          createdAt: now,
        });
      }
    }

    await tx.delete(verifications).where(eq(verifications.identifier, DEMO_RESET_IDENTIFIER));

    await tx.insert(verifications).values({
      id: DEMO_RESET_ID,
      identifier: DEMO_RESET_IDENTIFIER,
      value: now.toISOString(),
      expiresAt: new Date(now.getTime() + MARKER_TTL_MS),
      createdAt: now,
      updatedAt: now,
    });
  });
}

export async function ensureDemoData(
  userId: string,
  options: { db?: Database; now?: Date } = {},
): Promise<DemoResetResult> {
  const db = options.db ?? getDb();
  const now = options.now ?? new Date();
  const intervalMs = getDemoResetIntervalMs(process.env.DEMO_RESET_INTERVAL_HOURS);
  const lastResetAt = await readLastResetAt(db);
  const reset = !lastResetAt || shouldResetDemoData(lastResetAt, now, intervalMs);

  if (!reset) {
    return { reset: false };
  }

  await resetDemoData(userId, now, db);

  return { reset: true };
}
