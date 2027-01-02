# Task List: Flowstate

## Task 1: Scaffold Next.js project with TypeScript, ESLint, Prettier, Vitest, Playwright
**Description:** Create Next.js App Router project with strict TypeScript, ESLint, Prettier, Vitest, Playwright.
**Acceptance criteria:**
- [x] `npm run dev` starts the app.
- [x] `npm run build` succeeds.
- [x] `npm run typecheck` passes.
- [x] `npm run lint` passes.
- [x] `npm test` runs unit tests.
- [x] Playwright config exists.
**Verification:**
- [x] Run `npm run dev`, `npm run build`, `npm run typecheck`, `npm run lint`, `npm test`.
**Dependencies:** None
**Files likely touched:**
- `package.json`
- `tsconfig.json`
- `next.config.mjs`
- `.eslintrc.json`
- `.prettierrc`
- `vitest.config.ts`
- `playwright.config.ts`
**Estimated scope:** Large

## Task 2: Set up Supabase client, Drizzle schema for users, goals, milestones, tasks
**Description:** Configure Supabase client, Drizzle ORM schema for users, goals, milestones, tasks, and generate migrations.
**Acceptance criteria:**
- [x] Supabase client connects in development.
- [x] Drizzle schema defines users, goals, milestones, tasks.
- [x] Migration SQL is generated.
**Verification:**
- [x] Inspect schema file.
- [x] Run migration command.
**Dependencies:** Task 1
**Files likely touched:**
- `src/lib/supabase.ts`
- `src/server/db/schema.ts`
- `drizzle.config.ts`
- `supabase/migrations/*`
**Estimated scope:** Large

## Task 3: Integrate Better Auth with Supabase Postgres
**Description:** Integrate Better Auth with Supabase Postgres for sign-up, sign-in, sign-out, and session cookies.
**Acceptance criteria:**
- [x] Sign-up endpoint works.
- [x] Sign-in endpoint works.
- [x] Sign-out endpoint works.
- [x] Session cookie is set.
**Verification:**
- [x] Manual check with Better Auth test credentials.
**Dependencies:** Task 2
**Files likely touched:**
- `src/auth/*`
- `src/middleware.ts`
**Estimated scope:** Medium

## Task 4: Build app shell with dark-first minimal editorial layout, navigation
**Description:** Create root layout, navigation, and Overview page.
**Acceptance criteria:**
- [x] Layout renders.
- [x] Navigation links to Overview, Goals, Tasks, Analytics.
- [x] Design follows dark-first minimal editorial.
**Verification:**
- [x] Visual check of dev server.
**Dependencies:** Task 1
**Files likely touched:**
- `src/app/layout.tsx`
- `src/components/Nav.tsx`
- `src/app/page.tsx`
**Estimated scope:** Medium

## Task 5: Sign-up, sign-in, sign-out flows
**Description:** Build auth pages and form flows.
**Acceptance criteria:**
- [x] Sign-up form validates input.
- [x] Sign-in form validates input.
- [x] Sign-out button works.
**Verification:**
- [x] E2E tests pass.
**Dependencies:** Task 3
**Files likely touched:**
- `src/app/(auth)/*`
- `src/components/auth/*`
**Estimated scope:** Medium

## Task 6: Protected routes redirect unauthenticated users
**Description:** Middleware redirects unauthenticated users to sign-in.
**Acceptance criteria:**
- [x] Unauthenticated access to protected route redirects.
- [x] Authenticated access proceeds.
**Verification:**
- [x] E2E test.
**Dependencies:** Task 3
**Files likely touched:**
- `src/middleware.ts`
- `src/app/(protected)/*`
**Estimated scope:** Small

## Task 7: Create a goal with title, description, deadline
**Description:** Build goal form and server action.
**Acceptance criteria:**
- [x] Form validates required fields.
- [x] Goal saves with title, description, deadline.
**Verification:**
- [x] Unit and e2e tests.
**Dependencies:** Task 2
**Files likely touched:**
- `src/server/actions/goals.ts`
- `src/components/GoalForm.tsx`
**Estimated scope:** Medium

## Task 8: Add milestones to a goal, mark milestone complete
**Description:** Build milestone form and toggle complete.
**Acceptance criteria:**
- [x] Milestones can be added to a goal.
- [x] Milestone can be marked complete.
**Verification:**
- [x] Unit and e2e tests.
**Dependencies:** Task 7
**Files likely touched:**
- `src/server/actions/milestones.ts`
- `src/components/MilestoneList.tsx`
**Estimated scope:** Medium

## Task 9: Goal list filters by status
**Description:** Show active and completed goals.
**Acceptance criteria:**
- [x] List filters by status.
**Verification:**
- [x] Component test.
**Dependencies:** Task 7
**Files likely touched:**
- `src/app/goals/page.tsx`
- `src/lib/goalUtils.ts`
**Estimated scope:** Small

## Task 10: Create a task under a goal or milestone, set priority, due date
**Description:** Build task form with parent selection, priority, due date.
**Acceptance criteria:**
- [x] Task can be created under a goal or milestone.
- [x] Priority and due date are set.
**Verification:**
- [x] Unit and e2e tests.
**Dependencies:** Task 2
**Files likely touched:**
- `src/server/actions/tasks.ts`
- `src/components/TaskForm.tsx`
**Estimated scope:** Medium

## Task 11: Daily plan shows today's tasks, priority ordering
**Description:** Compute daily plan from tasks due today or overdue, ordered by priority.
**Acceptance criteria:**
- [x] Only today's tasks show.
- [x] Priority order is correct.
**Verification:**
- [x] Unit test for date logic.
**Dependencies:** Task 10
**Files likely touched:**
- `src/lib/dailyPlan.ts`
- `src/app/daily/page.tsx`
**Estimated scope:** Small

## Task 12: Toggle task complete, task list updates
**Description:** Build toggle action and list refresh.
**Acceptance criteria:**
- [x] Toggling status updates task.
- [x] Task list reflects change.
**Verification:**
- [x] E2e test.
**Dependencies:** Task 10
**Files likely touched:**
- `src/components/TaskList.tsx`
- `src/server/actions/tasks.ts`
**Estimated scope:** Small

## Task 13: Dashboard shows total goals, tasks, completed tasks, completion rate
**Description:** Compute and display dashboard counts.
**Acceptance criteria:**
- [x] Total goals, total tasks, completed tasks, completion rate are correct.
**Verification:**
- [x] Component test.
**Dependencies:** Tasks 7, 10
**Files likely touched:**
- `src/app/analytics/page.tsx`
- `src/lib/analytics.ts`
**Estimated scope:** Small

## Task 14: Trends show last 7, 30 days
**Description:** Build trend charts for last 7 and 30 days.
**Acceptance criteria:**
- [x] Charts show correct counts.
**Verification:**
- [x] Component test.
**Dependencies:** Task 13
**Files likely touched:**
- `src/components/TrendChart.tsx`
- `src/lib/trends.ts`
**Estimated scope:** Medium

## Task 15: Empty states for goals, tasks, milestones
**Description:** Show empty state messages when lists have no items.
**Acceptance criteria:**
- [x] Empty state renders for goals, tasks, milestones.
**Verification:**
- [x] Component tests.
**Dependencies:** Tasks 7, 10
**Files likely touched:**
- `src/components/EmptyState.tsx`
**Estimated scope:** Small

## Task 16: Error handling for API failures
**Description:** Show error messages for failed server actions.
**Acceptance criteria:**
- [x] Forms display API errors.
- [x] Lists handle fetch failures.
**Verification:**
- [x] Unit and e2e tests.
**Dependencies:** All prior tasks
**Files likely touched:**
- `src/components/ErrorBoundary.tsx`
- `src/lib/api.ts`
**Estimated scope:** Medium

## Task 17: Define domain module interfaces
**Description:** Formalize module interfaces from spec.
**Acceptance criteria:**
- [x] Interfaces documented in spec.
**Verification:**
- [x] Review spec.
**Dependencies:** Task 2
**Files likely touched:**
- `specs/SPEC-flowstate.md`
**Estimated scope:** Small

## Task 18: Define Drizzle adapter implementations
**Description:** Implement adapters for GoalModule, TaskModule, MilestoneModule, DailyPlanModule, AnalyticsModule.
**Acceptance criteria:**
- [x] Adapter functions exist for each module.
**Verification:**
- [x] Unit tests with fake database.
**Dependencies:** Task 17
**Files likely touched:**
- `src/server/db/adapters/*`
**Estimated scope:** Large

## Task 19: Define server action contracts and DomainError semantics
**Description:** Specify input/output types and error shape for all server actions.
**Acceptance criteria:**
- [x] Contracts documented.
- [x] DomainError shape defined.
**Verification:**
- [x] Type tests.
**Dependencies:** Tasks 1-16
**Files likely touched:**
- `specs/SPEC-flowstate.md`
- `src/server/actions/*`
**Estimated scope:** Medium

## Task 20: Add pagination to list surfaces
**Description:** Add limit and offset to list query params.
**Acceptance criteria:**
- [x] Default limit 20.
- [x] Max limit 100.
**Verification:**
- [x] Unit tests.
**Dependencies:** Task 17
**Files likely touched:**
- `src/server/actions/*`
- `src/lib/pagination.ts`
**Estimated scope:** Medium

## Task 21: Build public landing page
**Description:** Create public landing page at `/` with Hallmark design taste, dark-first minimal editorial style, and clear sign-up and sign-in calls to action.
**Acceptance criteria:**
- [x] Landing page renders for unauthenticated visitors at `/`.
- [x] Landing page owns `/`; app Overview lives at `/overview`.
- [x] Hero states value proposition and primary CTA links to sign-up.
- [x] Navigation shows sign-in and sign-up actions.
- [x] Page passes Hallmark floor and sweep.
- [x] Authenticated visitors see a link to Overview or route to `/overview`.
**Verification:**
- [x] Visual check of dev server at desktop and mobile widths.
- [x] E2E test for landing content and CTA links.
**Dependencies:** Tasks 4, 5
**Files likely touched:**
- `src/app/page.tsx`
- `src/components/landing/*`
**Estimated scope:** Medium

## Task 22: Add one-click demo sign-in with seeded demo data
**Description:** Add a seeded demo account with sample goals, milestones, and tasks. Add a server-side demo sign-in handler and "Try demo" buttons on landing, sign-in, and sign-up pages.
**Acceptance criteria:**
- [x] Demo account has sample goals, milestones, and tasks.
- [x] "Try demo" button works from `/`, `/sign-in`, and `/sign-up`.
- [x] Demo sign-in uses server-side credentials and sets a real session cookie.
- [x] Demo credentials are never exposed in browser code.
- [x] Demo data resets on a schedule.
**Verification:**
- [x] Unit test for seed or reset logic.
- [x] E2E test for demo sign-in from each entry point.
**Dependencies:** Tasks 7, 10, 21
**Files likely touched:**
- `src/app/api/auth/demo/route.ts`
- `src/components/auth/DemoButton.tsx`
- `src/lib/demo.ts`
- `src/server/db/seed.ts`
- `.env.example`
**Estimated scope:** Medium

## Task 23: Add focus session schema, FocusModule contract, and Drizzle adapter
**Description:** Add focusSessions table with id, userId, taskId, startedAt, endedAt, createdAt, foreign keys to users and tasks, list indexes, and a partial unique index for one running session per user. Export FocusSession and NewFocusSession. Add FocusModule and FocusSessionQuery to src/lib/domain.ts. Add pure focus validation and duration utilities. Implement the Drizzle adapter with ownership checks, one running session conflict, stop-once enforcement, and paginated list.
**Acceptance criteria:**
- [x] Migration creates focus_sessions with foreign keys and the one-running-session-per-user index.
- [x] Starting a session requires a task owned by the user and returns NOT_FOUND otherwise.
- [x] Starting while a session runs returns CONFLICT.
- [x] Stopping sets endedAt once; stopping a completed session returns CONFLICT.
- [x] listFocusSessions filters by taskId and paginates with shared limits.
**Verification:**
- [x] Unit tests for focus utilities and adapter with fake database.
- [x] Migration SQL inspected.
**Dependencies:** Tasks 2, 10, 17
**Files likely touched:**
- `src/server/db/schema.ts`
- `src/lib/domain.ts`
- `src/lib/focusUtils.ts`
- `src/server/db/adapters/focus.ts`
- `supabase/migrations/*`
**Estimated scope:** Large

## Task 24: Add focus session server actions with boundary validation
**Description:** Add startFocusSessionAction, stopFocusSessionAction, getActiveFocusSessionAction, and listFocusSessionsAction. Require a signed-in user, validate unknown input with zod, return ActionResult, and revalidate affected routes.
**Acceptance criteria:**
- [x] Unauthenticated calls return UNAUTHENTICATED.
- [x] Invalid start or stop input returns VALIDATION_ERROR with fieldErrors.
- [x] Start and stop return the updated session; active returns null when no session runs.
- [x] List returns Page<FocusSession>.
**Verification:**
- [x] Unit tests for actions with fake adapter.
**Dependencies:** Tasks 23, 19
**Files likely touched:**
- `src/server/actions/focus.ts`
**Estimated scope:** Medium

## Task 25: Build focus timer page with task picker, active session restore, tracked time, and navigation
**Description:** Build auth-gated /focus page with task picker, start and stop controls, elapsed time computed from server startedAt, active session restore after reload, session history, per-task tracked time, and sidebar navigation entry. Follow Studio Wall design rules.
**Acceptance criteria:**
- [x] /focus redirects unauthenticated users to /sign-in.
- [x] Starting a session shows a running timer; stopping ends it.
- [x] Reload restores the active session from stored startedAt.
- [x] Completed sessions show durations and tracked time per task.
- [x] Navigation includes Focus on desktop and mobile.
**Verification:**
- [x] Component tests and e2e test for start, reload restore, stop, and tracked time.
**Dependencies:** Tasks 24, 6
**Files likely touched:**
- `src/app/(protected)/focus/page.tsx`
- `src/components/FocusTimer.tsx`
- `src/components/Nav.tsx`
- `src/components/SidebarIcon.tsx`
**Estimated scope:** Large

## Task 26: Cover focus session rules, ownership, and timer flow with unit and e2e tests
**Description:** Add deterministic unit tests for duration math, validation, and adapter rules with fixed timestamps. Add a real-database check for the one-running-session index. Add e2e coverage for timer start, reload restore, stop, ownership rejection, and per-task tracked time.
**Acceptance criteria:**
- [x] Fixed-timestamp tests cover zero, negative, and multi-hour durations.
- [x] Concurrent start attempts leave one running session.
- [x] Cross-user task and session access fails with NOT_FOUND.
- [x] E2E covers start, reload restore, stop, and tracked time.
- [x] Coverage stays above thresholds.
**Verification:**
- [x] `npm test -- --coverage`
- [x] Targeted Playwright focus spec
**Dependencies:** Tasks 23, 24, 25
**Files likely touched:**
- `tests/unit/focus-utils.test.ts`
- `tests/unit/focus-actions.test.ts`
- `tests/unit/focus.real.test.ts`
- `tests/e2e/focus.spec.ts`
**Estimated scope:** Medium

## Task 27: Add weekly review week-range and aggregation helpers
**Description:** Add pure helpers for Monday-Sunday UTC week ranges, previous and next week shifts, formatted week labels, and the weekly review aggregate from goals, tasks, and completed focus sessions. Include deterministic sorting and completion-rate calculation.
**Acceptance criteria:**
- [ ] A date resolves to the Monday-Sunday UTC week containing it.
- [ ] Invalid dates fail, and week navigation shifts by exactly seven days.
- [ ] Weekly focus time includes only completed sessions started in the selected week.
- [ ] Summary covers tasks due in the week, completed due tasks, completion rate, and open tasks due by week end.
- [ ] Goal rows include focus time, sessions, due tasks, completion, and total task progress.
**Verification:**
- [ ] Unit tests cover week ranges, shifts, labels, empty data, focus filtering, and goal aggregation with fixed dates.
**Dependencies:** Tasks 2, 5, 23
**Files likely touched:**
- `src/lib/weeklyReview.ts`
- `tests/unit/weeklyReview.test.ts`
**Estimated scope:** Medium

## Task 28: Add weekly review read module for goals, tasks, and focus sessions
**Description:** Add a server read module that loads the signed-in user's goals, tasks, and completed focus sessions for the selected week and returns the weekly review aggregate. Scope every query by userId. Do not add schema changes.
**Acceptance criteria:**
- [ ] Reviews are scoped to the signed-in user's goals, tasks, and focus sessions.
- [ ] Tasks include goal context for rollups and open-work lists.
- [ ] Focus sessions cover only completed sessions started in the selected week.
- [ ] Invalid week dates return VALIDATION_ERROR.
- [ ] No schema or migration change is required.
**Verification:**
- [ ] Adapter tests with a fake database cover ownership, week filtering, and aggregation.
**Dependencies:** Tasks 27, 10, 23
**Files likely touched:**
- `src/server/db/adapters/weeklyReview.ts`
- `tests/unit/weeklyReview-adapter.test.ts`
**Estimated scope:** Medium

## Task 29: Build auth-gated /review page with week navigation, goal progress, open tasks, and navigation entry
**Description:** Build the auth-gated /review page with week query support, previous/next/current week links, summary metrics, goal progress rows, open task carryover, empty and error states, and a Review entry in the sidebar and command palette. Follow Studio Wall design rules.
**Acceptance criteria:**
- [ ] /review redirects unauthenticated users to /sign-in.
- [ ] Default shows the current Monday-Sunday week; `week` selects the containing week.
- [ ] Previous, next, and current week links work.
- [ ] Summary shows focus time, completed sessions, tasks due, completed due tasks, and completion rate.
- [ ] Goal rows and open tasks render from real data.
- [ ] Weekly review appears in sidebar and command palette.
- [ ] Focus lock blocks review navigation while a session is running.
**Verification:**
- [ ] Component test and e2e review spec cover page states and week navigation.
**Dependencies:** Tasks 28, 6, 25
**Files likely touched:**
- `src/app/(protected)/review/page.tsx`
- `src/components/AppShell.tsx`
- `src/components/CommandPalette.tsx`
- `src/components/SidebarIcon.tsx`
- `src/app/globals.css`
**Estimated scope:** Large

## Task 30: Cover weekly review dates, aggregation, page, and navigation flow with unit and e2e tests
**Description:** Add deterministic unit tests for week ranges and review aggregation, a page render test, and an e2e test for auth gating, current week, previous/next navigation, summary metrics, goal rows, open tasks, and navigation entry.
**Acceptance criteria:**
- [ ] Fixed-date tests cover Monday-Sunday boundaries, cross-year weeks, and shifts.
- [ ] Aggregation tests cover empty weeks, completed focus sessions, and goal rollups.
- [ ] E2E covers auth redirect, week navigation, summary, goal rows, and open tasks.
- [ ] Route appears in navigation and respects focus lock.
- [ ] Coverage stays above thresholds.
**Verification:**
- [ ] `npm test -- --coverage`
- [ ] Targeted Playwright review spec
**Dependencies:** Tasks 27, 28, 29
**Files likely touched:**
- `tests/unit/weeklyReview.test.ts`
- `tests/unit/weeklyReview-page.test.tsx`
- `tests/e2e/review.spec.ts`
**Estimated scope:** Medium
