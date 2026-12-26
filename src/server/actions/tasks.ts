'use server';

import { runApi } from '@/lib/api';
import type { ActionResult, Page, TaskQuery } from '@/lib/domain';
import { taskModule } from '@/server/db/adapters/tasks';
import type { Task } from '@/server/db/schema';
import { requireUserId } from '@/server/session';

export async function createTaskAction(input: unknown): Promise<ActionResult<Task>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return taskModule.createTask(userId, input);
  }, 'Could not create task.');
}

export async function listTasksAction(query?: TaskQuery): Promise<ActionResult<Page<Task>>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return taskModule.listTasks(userId, query);
  }, 'Could not load tasks.');
}

export async function updateTaskAction(
  taskId: string,
  input: unknown,
): Promise<ActionResult<Task>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return taskModule.updateTask(userId, taskId, input);
  }, 'Could not update task.');
}

export async function toggleTaskCompleteAction(
  taskId: string,
  isComplete: boolean,
): Promise<ActionResult<Task>> {
  return runApi(async () => {
    const userId = await requireUserId();
    return taskModule.toggleTaskComplete(userId, taskId, isComplete);
  }, 'Could not update task.');
}
