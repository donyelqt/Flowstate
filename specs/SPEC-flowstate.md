# Spec: Flowstate

## Objective

Build Flowstate as a personal execution system. Users create goals, add milestones, create tasks, plan daily work, track completion, view basic analytics, and run focus sessions against tasks. MVP includes focus timer, sessions, and time tracking.

## Architecture

Next.js App Router with React Server Components for pages and client components for interactive forms.
Better Auth handles sign-in and session cookies. Its database adapter uses Supabase Postgres via Drizzle.
Drizzle ORM accesses Supabase Postgres.
Recharts renders analytics charts.
Tailwind CSS with shadcn/ui provides styling.
Supabase provides PostgreSQL.

Data model:
users: id, email, name, createdAt.
goals: id, title, description, deadline, status, createdAt.
milestones: id, goalId, title, order, isComplete.
tasks: id, goalId (required), milestoneId (optional), title, description, priority, dueDate, isComplete, createdAt.
focusSessions: id, userId (required), taskId (required), startedAt, endedAt (optional), createdAt.

Domain rules:
A task must have a goalId.
A task may have a milestoneId only if that milestone belongs to the same goal.
A task is in the daily plan if dueDate is set and dueDate <= today and not completed.
Completion rate is completed tasks divided by total tasks in the selected period.
A focus session belongs to one user and one task owned by that user.
A user has at most one running focus session; a session is running while endedAt is null.
Stopping a session sets endedAt once, and endedAt must be later than startedAt.
Time tracked for a task is the sum of its completed focus session durations.

List surfaces are paginated with limit and offset. Default limit is 20. Max limit is 100.

Server actions accept unknown input, validate it with zod at the boundary, and return ActionResult<T>. They do not throw across the action boundary. Adapters throw DomainError; runApi converts DomainError or unexpected failures into `{ ok: false, error }`.

### ActionResult and DomainError

`ActionResult<T>` is either `{ ok: true, data: T }` or `{ ok: false, error: DomainErrorShape }`. Server actions return this shape and components render `error.message` through `getApiErrorMessage`.

`DomainErrorShape` contains a `DomainErrorCode`, a user-safe `message`, and optional `fieldErrors` keyed by field name. Codes are `UNAUTHENTICATED`, `FORBIDDEN`, `VALIDATION_ERROR`, `NOT_FOUND`, `INVALID_RELATION`, `CONFLICT`, `CONFIGURATION_ERROR`, and `DATABASE_ERROR`. `DomainError` carries the same shape and exposes `toJSON()`; unexpected errors map to `DATABASE_ERROR` with the action fallback message.

Build order:
identity → goals → tasks → analytics → focus.

Post-MVP extension: weekly review.

Domain module interfaces:
Every module takes an explicit userId and enforces ownership. Module input is unknown at the boundary and is validated with zod before use. List results use Page<T> with items, total, limit, and offset. PageQuery accepts optional limit and offset; defaults are 20 and 0, limit is capped at 100, and negative offsets clamp to 0.

GoalModule:

- createGoal(userId: string, input: unknown): Promise<Goal>
- getGoal(userId: string, goalId: string): Promise<Goal>
- listGoals(userId: string, query?: GoalQuery): Promise<Page<Goal>>
- updateGoal(userId: string, goalId: string, input: unknown): Promise<Goal>
- deleteGoal(userId: string, goalId: string): Promise<void>

TaskModule:

- createTask(userId: string, input: unknown): Promise<Task>
- listTasks(userId: string, query?: TaskQuery): Promise<Page<Task>>
- updateTask(userId: string, taskId: string, input: unknown): Promise<Task>
- toggleTaskComplete(userId: string, taskId: string, isComplete: boolean): Promise<Task>

MilestoneModule:

- addMilestone(userId: string, goalId: string, input: unknown): Promise<Milestone>
- listMilestones(userId: string, goalId: string, query?: PageQuery): Promise<Page<Milestone>>
- setMilestoneComplete(userId: string, milestoneId: string, isComplete: boolean): Promise<Milestone>

DailyPlanModule:

- buildDailyPlan(userId: string, today: string, query?: PageQuery): Promise<Page<Task>>

FocusModule:

- startFocusSession(userId: string, input: unknown): Promise<FocusSession>
- stopFocusSession(userId: string, sessionId: string): Promise<FocusSession>
- getActiveFocusSession(userId: string): Promise<FocusSession | null>
- listFocusSessions(userId: string, query?: FocusSessionQuery): Promise<Page<FocusSession>>

Analytics read:

- computeDashboardAndTrends(userId: string, today: string): Promise<AnalyticsData>

GoalQuery adds status to PageQuery. TaskQuery adds goalId, milestoneId, and isComplete to PageQuery. FocusSessionQuery adds taskId to PageQuery.

### Weekly review (post-MVP)

A weekly review summarizes one Monday-Sunday UTC week for the signed-in user from existing goals, tasks, and completed focus sessions. It adds no schema.

Week rules:

- A date resolves to the Monday-Sunday UTC week containing it.
- A `week` query value selects the week containing that date; a missing or invalid value falls back to the current week.
- Week navigation shifts by exactly seven days.
- Completed focus sessions count when `startedAt` is inside the selected week and `endedAt` is set.
- Focus totals are the sum of completed session durations in the week.
- Tasks due in the week are counted by `dueDate` inside the week.
- Completion rate is completed due tasks divided by due tasks.
- Open tasks with a `dueDate` on or before the week end are listed for carryover.
- Goal rows include only goals with due tasks or completed focus sessions in the week.

Read module:

- `buildWeeklyReview(userId: string, weekStart: string): Promise<WeeklyReview>`

`WeeklyReview` contains `weekStart`, `weekEnd`, `weekLabel`, `focusMs`, `focusSessions`, `dueTasks`, `completedDueTasks`, `completionRate`, `openDueTasks`, and `goals`. Goal rows include goal title, status, focus time, session count, due task counts, and total task completion.

The weekly review route is `/review`. It is auth-gated and reachable from the sidebar and command palette. Focus lock while a session is running blocks navigation to it.

## Tech Stack

Next.js 15, React 19, TypeScript strict.
Better Auth.
Supabase Postgres.
Drizzle ORM.
Tailwind CSS, shadcn/ui.
Recharts.
Vitest, Testing Library, Playwright.
ESLint, Prettier.

## Commands

Build: npm run build
Test: npm test -- --coverage
Lint: npm run lint
Dev: npm run dev
Typecheck: npm run typecheck
E2E: npx playwright test

## Project Structure

src/app: App Router pages and layouts.
src/components: React components.
src/lib: Shared utilities.
src/server: Server actions and database access.
tests/unit: Unit tests.
tests/e2e: End-to-end tests.
docs: Documentation.
specs: Specifications.
tasks: Plan and task list.

## Code Style

TypeScript strict mode.
Functional components.
Named exports.
camelCase for functions and variables.
PascalCase for components.
Single quotes.
Semicolons.
Two-space indent.
Trailing commas.
No unused variables.

Example:

```ts
export function TaskCard({ task }: TaskCardProps) {
  return <div>{task.title}</div>;
}
```

## Testing Strategy

Vitest for unit tests.
Testing Library for component tests.
Playwright for end-to-end tests.
Coverage thresholds: 80 percent lines, 75 percent branches.
Test locations: tests/unit and tests/e2e.
Focus session tests use fixed timestamps to assert duration and tracked time deterministically.

## Boundaries

Always: Run tests before commits. Follow naming conventions. Validate inputs.
Ask first: Database schema changes. Adding dependencies. Changing CI config.
Never: Commit secrets. Edit vendor directories. Remove failing tests.

## Success Criteria

User can sign up and sign in.
User can create a goal with milestones.
User can create tasks under goals or milestones.
User can view a daily plan with today's tasks.
User can mark tasks complete.
User can start and stop a focus session on a task.
Tracked time equals the sum of completed focus session durations.
User can review a Monday-Sunday week with due tasks, focus time, goal progress, and open carryover tasks.
Dashboard shows counts and completion rate.
Build passes.
All tests pass.

## Open Questions

None.
