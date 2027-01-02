# Implementation Plan: Flowstate

## Overview
Build Flowstate MVP: auth, goals, milestones, tasks, daily plan, dashboard analytics, focus sessions, time tracking.

## Architecture Decisions
- Next.js App Router with React Server Components for pages and client components for interactive forms.
- Better Auth with Supabase Postgres and Drizzle ORM.
- Tailwind CSS with shadcn/ui and Recharts.
- Dark-first minimal editorial design.
- Focus sessions store server timestamps, belong to one user and one task, and allow at most one running session per user.

## Task List

### Phase 1: Foundation
- [x] Task 1: Scaffold Next.js project with TypeScript, ESLint, Prettier, Vitest, Playwright.
- [x] Task 2: Set up Supabase client and Drizzle schema for users, goals, milestones, tasks.
- [x] Task 3: Integrate Better Auth with Supabase Postgres.
- [x] Task 4: Build app shell with dark-first minimal editorial layout and navigation.

### Checkpoint: Foundation
- [x] Project scaffold works.
- [x] Schema exists.
- [x] Auth integration exists.
- [x] Shell renders.

### Phase 2: Identity
- [x] Task 5: User can sign up, sign in, sign out.
- [x] Task 6: Protected routes redirect unauthenticated users.

### Checkpoint: Identity
- [x] Auth flows work.
- [x] Route protection works.

### Phase 3: Goals
- [x] Task 7: User can create a goal with title, description, deadline.
- [x] Task 8: User can add milestones to a goal and mark milestone complete.
- [x] Task 9: Goal list shows active and completed goals.

### Checkpoint: Goals
- [x] Goal CRUD works.
- [x] Milestones work.
- [x] Goal list filters correctly.

### Phase 4: Tasks
- [x] Task 10: User can create a task under a goal or milestone, set priority and due date.
- [x] Task 11: Daily plan shows today's tasks with priority ordering.
- [x] Task 12: User can toggle task complete; task list updates.

### Checkpoint: Tasks
- [x] Task CRUD works.
- [x] Daily plan filters by date.
- [x] Completion toggle works.

### Phase 5: Analytics
- [x] Task 13: Dashboard shows total goals, tasks, completed tasks, completion rate.
- [x] Task 14: Trends show last 7 and 30 days.

### Checkpoint: Analytics
- [x] Dashboard numbers correct.
- [x] Trend charts render.

### Phase 6: Polish
- [x] Task 15: Empty states for goals, tasks, milestones.
- [x] Task 16: Error handling for API failures.

### Checkpoint: Complete
- [x] All acceptance criteria met.
- [x] Ready for review.

### Phase 7: Interface and Adapter Contracts
- [x] Task 17: Define domain module interfaces for GoalModule, TaskModule, MilestoneModule, DailyPlanModule, AnalyticsModule.
- [x] Task 18: Define Drizzle adapter implementations for those modules.
- [x] Task 19: Define server action contracts and DomainError semantics.
- [x] Task 20: Add pagination to list surfaces.

### Checkpoint: Interfaces
- [x] Interface contracts defined.
- [x] Adapters defined.
- [x] Error semantics defined.
- [x] Pagination defined.

### Phase 8: Public Landing Page
- [x] Task 21: Build public landing page at `/` with Hallmark design taste and sign-up and sign-in CTAs.

### Checkpoint: Landing
- [x] Public landing page renders for visitors.
- [x] CTA links reach sign-up and sign-in.

### Phase 9: Demo Mode
- [x] Task 22: Add one-click demo sign-in with seeded demo data.

### Checkpoint: Demo
- [x] Demo sign-in enters seeded account.
- [x] Demo data resets on schedule.

### Phase 10: Focus
- [x] Task 23: Add focus session schema, FocusModule contract, and Drizzle adapter.
- [x] Task 24: Add focus session server actions with boundary validation.
- [x] Task 25: Build focus timer page with task picker, active session restore, tracked time, and navigation.
- [x] Task 26: Cover focus session rules, ownership, and timer flow with unit and e2e tests.

### Checkpoint: Focus
- [x] Focus session starts and stops against an owned task.
- [x] Only one active focus session exists per user.
- [x] Completed session durations roll up as tracked time.
- [x] Focus route is auth-gated and reachable from navigation.
- [x] Focus unit and e2e tests pass.

### Phase 11: Weekly Review (post-MVP)
- [ ] Task 27: Add weekly review week-range and aggregation helpers.
- [ ] Task 28: Add weekly review read module for goals, tasks, and focus sessions.
- [ ] Task 29: Build auth-gated /review page with week navigation, goal progress, open tasks, and navigation entry.
- [ ] Task 30: Cover weekly review dates, aggregation, page, and navigation flow with unit and e2e tests.

### Checkpoint: Weekly Review
- [ ] Current week is Monday through Sunday and supports previous, next, and current week links.
- [ ] Summary shows focus time, completed sessions, tasks due, completed due tasks, and completion rate.
- [ ] Goal breakdown uses real tasks and completed focus sessions.
- [ ] Open tasks due by week end are listed for carryover.
- [ ] Review route is auth-gated and reachable from sidebar and command palette.
- [ ] Weekly review unit and e2e tests pass.

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Auth misconfiguration | High | Test sign-up, sign-in, sign-out in e2e. |
| Date filtering wrong | High | Unit test daily plan with fixed dates. |
| Schema drift | High | Generate migrations from Drizzle schema. |
| Missing error states | Medium | Add error handling to forms and lists. |
| Timer drift or stale active session | Medium | Store startedAt and endedAt on the server; restore active session from database. |
| Concurrent starts create two running sessions | Medium | Partial unique index on running session per user; map conflict to CONFLICT. |

## Open Questions
None.
