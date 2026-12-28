import { timingSafeEqual } from 'node:crypto';

import { NextResponse, type NextRequest } from 'next/server';

import { DomainError } from '@/lib/domain';
import type { TaskUpdateData } from '@/lib/taskUtils';
import { createGoalModule } from '@/server/db/adapters/goals';
import { createMilestoneModule } from '@/server/db/adapters/milestones';
import { createTaskModule } from '@/server/db/adapters/tasks';
import { getDb } from '@/server/db';
import { users } from '@/server/db/schema';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const BENCH_USER_ID = 'bench-user';
const BENCH_USER_EMAIL = 'bench-user@flowstate.test';
const BENCH_USER_NAME = 'Bench User';

function isAuthorized(request: NextRequest): boolean {
  if (process.env.BENCH_ENABLED !== '1') return false;

  const expected = process.env.BENCH_SECRET;
  const provided = request.headers.get('x-bench-secret');

  if (!expected || !provided) return false;

  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);

  return (
    expectedBuffer.length === providedBuffer.length &&
    timingSafeEqual(expectedBuffer, providedBuffer)
  );
}

async function readBody(request: NextRequest): Promise<Record<string, unknown> | null> {
  const value = await request.json().catch(() => null);

  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null;
}

function fail(code: string, status = 400): NextResponse {
  return NextResponse.json({ error: code }, { status });
}

export async function POST(request: NextRequest): Promise<Response> {
  if (!isAuthorized(request)) return new NextResponse(null, { status: 404 });

  const payload = await readBody(request);
  if (!payload) return fail('INVALID_BODY');

  const action = payload.action;
  const db = getDb();
  const goals = createGoalModule(db);
  const milestones = createMilestoneModule(db);
  const tasks = createTaskModule(db);

  try {
    if (action === 'ensureUser') {
      await db
        .insert(users)
        .values({ id: BENCH_USER_ID, email: BENCH_USER_EMAIL, name: BENCH_USER_NAME })
        .onConflictDoNothing({ target: users.id });

      return NextResponse.json({ id: BENCH_USER_ID });
    }

    if (action === 'createGoal') {
      const title = payload.title;

      if (typeof title !== 'string' || !title.trim()) return fail('VALIDATION_ERROR');

      const created = await goals.createGoal(BENCH_USER_ID, { title: title.trim() });

      return NextResponse.json({ id: created.id });
    }

    if (action === 'addMilestone') {
      const goalId = payload.goalId;
      const title = payload.title;

      if (typeof goalId !== 'string' || typeof title !== 'string' || !title.trim()) {
        return fail('VALIDATION_ERROR');
      }

      const created = await milestones.addMilestone(BENCH_USER_ID, goalId, { title: title.trim() });

      return NextResponse.json({ order: created.order });
    }

    if (action === 'deleteGoal') {
      const goalId = payload.goalId;

      if (typeof goalId !== 'string') return fail('VALIDATION_ERROR');

      await goals.deleteGoal(BENCH_USER_ID, goalId);

      return NextResponse.json({ deleted: true });
    }

    if (action === 'listMilestones') {
      const goalId = payload.goalId;

      if (typeof goalId !== 'string') return fail('VALIDATION_ERROR');

      const page = await milestones.listMilestones(BENCH_USER_ID, goalId);

      return NextResponse.json({
        items: page.items.map((milestone) => ({ id: milestone.id, order: milestone.order })),
      });
    }

    if (action === 'createTask') {
      const goalId = payload.goalId;
      const title = payload.title;

      if (typeof goalId !== 'string' || typeof title !== 'string' || !title.trim()) {
        return fail('VALIDATION_ERROR');
      }

      if (
        payload.priority !== undefined &&
        payload.priority !== 'low' &&
        payload.priority !== 'medium' &&
        payload.priority !== 'high'
      ) {
        return fail('VALIDATION_ERROR');
      }

      const priority =
        payload.priority === 'low' || payload.priority === 'medium' || payload.priority === 'high'
          ? payload.priority
          : 'medium';

      const created = await tasks.createTask(BENCH_USER_ID, {
        goalId,
        milestoneId:
          typeof payload.milestoneId === 'string' && payload.milestoneId.length > 0
            ? payload.milestoneId
            : null,
        title: title.trim(),
        description:
          typeof payload.description === 'string' && payload.description.trim().length > 0
            ? payload.description.trim()
            : null,
        priority,
        dueDate:
          typeof payload.dueDate === 'string' && payload.dueDate.length > 0
            ? payload.dueDate
            : null,
      });

      return NextResponse.json({ id: created.id });
    }

    if (action === 'updateTask') {
      const taskId = payload.taskId;

      if (typeof taskId !== 'string') return fail('VALIDATION_ERROR');

      const input: TaskUpdateData = {};

      if (payload.goalId !== undefined) {
        if (typeof payload.goalId !== 'string') return fail('VALIDATION_ERROR');
        input.goalId = payload.goalId;
      }

      if (payload.milestoneId !== undefined) {
        if (payload.milestoneId !== null && typeof payload.milestoneId !== 'string') {
          return fail('VALIDATION_ERROR');
        }
        input.milestoneId = payload.milestoneId;
      }

      if (payload.title !== undefined) {
        if (typeof payload.title !== 'string' || !payload.title.trim()) {
          return fail('VALIDATION_ERROR');
        }
        input.title = payload.title.trim();
      }

      if (payload.description !== undefined) {
        if (typeof payload.description !== 'string') return fail('VALIDATION_ERROR');
        input.description =
          payload.description.trim().length > 0 ? payload.description.trim() : null;
      }

      if (payload.priority !== undefined) {
        if (
          payload.priority !== 'low' &&
          payload.priority !== 'medium' &&
          payload.priority !== 'high'
        ) {
          return fail('VALIDATION_ERROR');
        }
        input.priority = payload.priority;
      }

      if (payload.dueDate !== undefined) {
        if (payload.dueDate !== null && typeof payload.dueDate !== 'string') {
          return fail('VALIDATION_ERROR');
        }
        input.dueDate = payload.dueDate;
      }

      const updated = await tasks.updateTask(BENCH_USER_ID, taskId, input);

      return NextResponse.json({ id: updated.id });
    }

    if (action === 'toggleTaskComplete') {
      const taskId = payload.taskId;
      const isComplete = payload.isComplete;

      if (typeof taskId !== 'string' || typeof isComplete !== 'boolean') {
        return fail('VALIDATION_ERROR');
      }

      const updated = await tasks.toggleTaskComplete(BENCH_USER_ID, taskId, isComplete);

      return NextResponse.json({ id: updated.id, isComplete: updated.isComplete });
    }

    if (action === 'listTasks') {
      const query: {
        goalId?: string;
        milestoneId?: string;
        isComplete?: boolean;
        limit?: number;
        offset?: number;
      } = {};

      if (payload.goalId !== undefined) {
        if (typeof payload.goalId !== 'string') return fail('VALIDATION_ERROR');
        query.goalId = payload.goalId;
      }

      if (payload.milestoneId !== undefined) {
        if (payload.milestoneId === null) {
          // Null means no milestone filter.
        } else if (typeof payload.milestoneId !== 'string') {
          return fail('VALIDATION_ERROR');
        } else {
          query.milestoneId = payload.milestoneId;
        }
      }

      if (payload.isComplete !== undefined) {
        if (typeof payload.isComplete !== 'boolean') return fail('VALIDATION_ERROR');
        query.isComplete = payload.isComplete;
      }

      const limit = payload.limit;

      if (limit !== undefined) {
        if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > 100) {
          return fail('VALIDATION_ERROR');
        }
        query.limit = limit;
      }

      const offset = payload.offset;

      if (offset !== undefined) {
        if (typeof offset !== 'number' || !Number.isInteger(offset) || offset < 0) {
          return fail('VALIDATION_ERROR');
        }
        query.offset = offset;
      }

      const page = await tasks.listTasks(BENCH_USER_ID, query);

      return NextResponse.json({
        items: page.items.map((task) => ({
          id: task.id,
          goalId: task.goalId,
          milestoneId: task.milestoneId,
          title: task.title,
          isComplete: task.isComplete,
          priority: task.priority,
          dueDate: task.dueDate,
        })),
        total: page.total,
      });
    }

    return fail('UNKNOWN_ACTION');
  } catch (error) {
    if (error instanceof DomainError) {
      const status = error.code === 'NOT_FOUND' ? 404 : 400;

      return NextResponse.json({ error: error.code, message: error.message }, { status });
    }

    console.error('bench route failed', error);

    return fail('INTERNAL_ERROR', 500);
  }
}
