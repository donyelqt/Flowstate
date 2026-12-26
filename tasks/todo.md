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
- [ ] Unauthenticated access to protected route redirects.
- [ ] Authenticated access proceeds.
**Verification:**
- [ ] E2E test.
**Dependencies:** Task 3
**Files likely touched:**
- `src/middleware.ts`
- `src/app/(protected)/*`
**Estimated scope:** Small

## Task 7: Create a goal with title, description, deadline
**Description:** Build goal form and server action.
**Acceptance criteria:**
- [ ] Form validates required fields.
- [ ] Goal saves with title, description, deadline.
**Verification:**
- [ ] Unit and e2e tests.
**Dependencies:** Task 2
**Files likely touched:**
- `src/server/actions/goals.ts`
- `src/components/GoalForm.tsx`
**Estimated scope:** Medium

## Task 8: Add milestones to a goal, mark milestone complete
**Description:** Build milestone form and toggle complete.
**Acceptance criteria:**
- [ ] Milestones can be added to a goal.
- [ ] Milestone can be marked complete.
**Verification:**
- [ ] Unit and e2e tests.
**Dependencies:** Task 7
**Files likely touched:**
- `src/server/actions/milestones.ts`
- `src/components/MilestoneList.tsx`
**Estimated scope:** Medium

## Task 9: Goal list filters by status
**Description:** Show active and completed goals.
**Acceptance criteria:**
- [ ] List filters by status.
**Verification:**
- [ ] Component test.
**Dependencies:** Task 7
**Files likely touched:**
- `src/app/goals/page.tsx`
- `src/lib/goalUtils.ts`
**Estimated scope:** Small

## Task 10: Create a task under a goal or milestone, set priority, due date
**Description:** Build task form with parent selection, priority, due date.
**Acceptance criteria:**
- [ ] Task can be created under a goal or milestone.
- [ ] Priority and due date are set.
**Verification:**
- [ ] Unit and e2e tests.
**Dependencies:** Task 2
**Files likely touched:**
- `src/server/actions/tasks.ts`
- `src/components/TaskForm.tsx`
**Estimated scope:** Medium

## Task 11: Daily plan shows today's tasks, priority ordering
**Description:** Compute daily plan from tasks due today or overdue, ordered by priority.
**Acceptance criteria:**
- [ ] Only today's tasks show.
- [ ] Priority order is correct.
**Verification:**
- [ ] Unit test for date logic.
**Dependencies:** Task 10
**Files likely touched:**
- `src/lib/dailyPlan.ts`
- `src/app/daily/page.tsx`
**Estimated scope:** Small

## Task 12: Toggle task complete, task list updates
**Description:** Build toggle action and list refresh.
**Acceptance criteria:**
- [ ] Toggling status updates task.
- [ ] Task list reflects change.
**Verification:**
- [ ] E2e test.
**Dependencies:** Task 10
**Files likely touched:**
- `src/components/TaskList.tsx`
- `src/server/actions/tasks.ts`
**Estimated scope:** Small

## Task 13: Dashboard shows total goals, tasks, completed tasks, completion rate
**Description:** Compute and display dashboard counts.
**Acceptance criteria:**
- [ ] Total goals, total tasks, completed tasks, completion rate are correct.
**Verification:**
- [ ] Component test.
**Dependencies:** Tasks 7, 10
**Files likely touched:**
- `src/app/analytics/page.tsx`
- `src/lib/analytics.ts`
**Estimated scope:** Small

## Task 14: Trends show last 7, 30 days
**Description:** Build trend charts for last 7 and 30 days.
**Acceptance criteria:**
- [ ] Charts show correct counts.
**Verification:**
- [ ] Component test.
**Dependencies:** Task 13
**Files likely touched:**
- `src/components/TrendChart.tsx`
- `src/lib/trends.ts`
**Estimated scope:** Medium

## Task 15: Empty states for goals, tasks, milestones
**Description:** Show empty state messages when lists have no items.
**Acceptance criteria:**
- [ ] Empty state renders for goals, tasks, milestones.
**Verification:**
- [ ] Component tests.
**Dependencies:** Tasks 7, 10
**Files likely touched:**
- `src/components/EmptyState.tsx`
**Estimated scope:** Small

## Task 16: Error handling for API failures
**Description:** Show error messages for failed server actions.
**Acceptance criteria:**
- [ ] Forms display API errors.
- [ ] Lists handle fetch failures.
**Verification:**
- [ ] Unit and e2e tests.
**Dependencies:** All prior tasks
**Files likely touched:**
- `src/components/ErrorBoundary.tsx`
- `src/lib/api.ts`
**Estimated scope:** Medium

## Task 17: Define domain module interfaces
**Description:** Formalize module interfaces from spec.
**Acceptance criteria:**
- [ ] Interfaces documented in spec.
**Verification:**
- [ ] Review spec.
**Dependencies:** Task 2
**Files likely touched:**
- `specs/SPEC-flowstate.md`
**Estimated scope:** Small

## Task 18: Define Drizzle adapter implementations
**Description:** Implement adapters for GoalModule, TaskModule, MilestoneModule, DailyPlanModule, AnalyticsModule.
**Acceptance criteria:**
- [ ] Adapter functions exist for each module.
**Verification:**
- [ ] Unit tests with fake database.
**Dependencies:** Task 17
**Files likely touched:**
- `src/server/db/adapters/*`
**Estimated scope:** Large

## Task 19: Define server action contracts and DomainError semantics
**Description:** Specify input/output types and error shape for all server actions.
**Acceptance criteria:**
- [ ] Contracts documented.
- [ ] DomainError shape defined.
**Verification:**
- [ ] Type tests.
**Dependencies:** Tasks 1-16
**Files likely touched:**
- `specs/SPEC-flowstate.md`
- `src/server/actions/*`
**Estimated scope:** Medium

## Task 20: Add pagination to list surfaces
**Description:** Add limit and offset to list query params.
**Acceptance criteria:**
- [ ] Default limit 20.
- [ ] Max limit 100.
**Verification:**
- [ ] Unit tests.
**Dependencies:** Task 17
**Files likely touched:**
- `src/server/actions/*`
- `src/lib/pagination.ts`
**Estimated scope:** Medium

## Task 21: Build public landing page
**Description:** Create public landing page at `/` with Hallmark design taste, dark-first minimal editorial style, and clear sign-up and sign-in calls to action.
**Acceptance criteria:**
- [ ] Landing page renders for unauthenticated visitors at `/`.
- [ ] Landing page owns `/`; app Overview lives at `/overview`.
- [ ] Hero states value proposition and primary CTA links to sign-up.
- [ ] Navigation shows sign-in and sign-up actions.
- [ ] Page passes Hallmark floor and sweep.
- [ ] Authenticated visitors see a link to Overview or route to `/overview`.
**Verification:**
- [ ] Visual check of dev server at desktop and mobile widths.
- [ ] E2E test for landing content and CTA links.
**Dependencies:** Tasks 4, 5
**Files likely touched:**
- `src/app/page.tsx`
- `src/components/landing/*`
**Estimated scope:** Medium

## Task 22: Add one-click demo sign-in with seeded demo data
**Description:** Add a seeded demo account with sample goals, milestones, and tasks. Add a server-side demo sign-in handler and "Try demo" buttons on landing, sign-in, and sign-up pages.
**Acceptance criteria:**
- [ ] Demo account has sample goals, milestones, and tasks.
- [ ] "Try demo" button works from `/`, `/sign-in`, and `/sign-up`.
- [ ] Demo sign-in uses server-side credentials and sets a real session cookie.
- [ ] Demo credentials are never exposed in browser code.
- [ ] Demo data resets on a schedule.
**Verification:**
- [ ] Unit test for seed or reset logic.
- [ ] E2E test for demo sign-in from each entry point.
**Dependencies:** Tasks 7, 10, 21
**Files likely touched:**
- `src/app/api/auth/demo/route.ts`
- `src/components/auth/DemoButton.tsx`
- `src/lib/demo.ts`
- `src/server/db/seed.ts`
- `.env.example`
**Estimated scope:** Medium
