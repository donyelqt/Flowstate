import { createHash, randomUUID } from 'node:crypto';

import { hashPassword } from 'better-auth/crypto';
import { and, eq } from 'drizzle-orm';

import { buildDemoDataset, getDemoResetIntervalMs, shouldResetDemoData } from '@/lib/demo';
import { getDb, type Database } from '@/server/db';
import { accounts, goals, milestones, tasks, users, verifications } from '@/server/db/schema';

export const DEMO_RESET_IDENTIFIER = 'flowstate-demo-reset';
export const DEMO_RESET_ID = 'flowstate-demo-reset';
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
// Precomputed hash for DEFAULT_DEMO_PASSWORD so the first demo sign-in does not
// pay the scrypt cost. Regenerate when the default password changes.
const DEFAULT_DEMO_PASSWORD_HASH =
  '88480ec1f25fd87dba29719865b0d3af:5d513f9a61ec8a08eec658c4c032ceb174f827f4746ad730a820a209df6bb7313c583e57dfac9cfe9d4052013f56c45b070e62dc9c77903981bf052f78b50cde';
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

async function resolveDemoPasswordHash(password: string): Promise<string> {
  if (password === DEFAULT_DEMO_PASSWORD) {
    return DEFAULT_DEMO_PASSWORD_HASH;
  }

  return hashPassword(password);
}

async function readPasswordFingerprint(db: Database): Promise<string | null> {
  const [marker] = await db
    .select({ value: verifications.value })
    .from(verifications)
    .where(eq(verifications.id, DEMO_PASSWORD_FINGERPRINT_ID))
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
      identifier: DEMO_PASSWORD_FINGERPRINT_ID,
      value,
      expiresAt: new Date(now.getTime() + MARKER_TTL_MS),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: verifications.id,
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

    const passwordHash = await resolveDemoPasswordHash(credentials.password);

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

  const passwordHash = await resolveDemoPasswordHash(credentials.password);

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

    const insertedGoals = await tx
      .insert(goals)
      .values(
        dataset.map((goal) => ({
          userId,
          title: goal.title,
          description: goal.description,
          deadline: goal.deadline,
          status: goal.status,
          createdAt: now,
        })),
      )
      .returning({ id: goals.id, title: goals.title });

    if (insertedGoals.length !== dataset.length) {
      throw new Error('Could not create demo goals.');
    }

    const goalIdsByTitle = new Map(insertedGoals.map((row) => [row.title, row.id]));

    function goalIdFor(title: string) {
      const id = goalIdsByTitle.get(title);
      if (!id) {
        throw new Error('Demo goal not found.');
      }
      return id;
    }

    const milestoneValues = dataset.flatMap((goal) =>
      goal.milestones.map((milestone) => ({
        goalId: goalIdFor(goal.title),
        title: milestone.title,
        order: milestone.order,
        isComplete: milestone.isComplete,
      })),
    );

    const insertedMilestones = await tx
      .insert(milestones)
      .values(milestoneValues)
      .returning({ id: milestones.id, goalId: milestones.goalId, order: milestones.order });

    if (insertedMilestones.length !== milestoneValues.length) {
      throw new Error('Could not create demo milestones.');
    }

    // Demo milestones are seeded with order equal to their index, which is what
    // task.milestoneIndex references.
    const milestoneIdsByKey = new Map(
      insertedMilestones.map((row) => [`${row.goalId}:${row.order}`, row.id]),
    );

    const taskValues = dataset.flatMap((goal) => {
      const goalId = goalIdFor(goal.title);

      return goal.tasks.map((task) => {
        const milestoneId =
          task.milestoneIndex === null
            ? null
            : milestoneIdsByKey.get(`${goalId}:${task.milestoneIndex}`);

        if (task.milestoneIndex !== null && !milestoneId) {
          throw new Error('Demo milestone not found.');
        }

        return {
          goalId,
          milestoneId: milestoneId ?? null,
          title: task.title,
          description: task.description,
          priority: task.priority,
          dueDate: task.dueDate,
          isComplete: task.isComplete,
          createdAt: now,
        };
      });
    });

    if (taskValues.length > 0) {
      await tx.insert(tasks).values(taskValues);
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
