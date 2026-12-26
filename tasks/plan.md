# Implementation Plan: Flowstate

## Overview
Build Flowstate MVP: auth, goals, milestones, tasks, daily plan, dashboard analytics.

## Architecture Decisions
- Next.js App Router with React Server Components for pages and client components for interactive forms.
- Better Auth with Supabase Postgres and Drizzle ORM.
- Tailwind CSS with shadcn/ui and Recharts.
- Dark-first minimal editorial design.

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
- [ ] Task 6: Protected routes redirect unauthenticated users.

### Checkpoint: Identity
- [x] Auth flows work.
- [ ] Route protection works.

### Phase 3: Goals
- [ ] Task 7: User can create a goal with title, description, deadline.
- [ ] Task 8: User can add milestones to a goal and mark milestone complete.
- [ ] Task 9: Goal list shows active and completed goals.

### Checkpoint: Goals
- [ ] Goal CRUD works.
- [ ] Milestones work.
- [ ] Goal list filters correctly.

### Phase 4: Tasks
- [ ] Task 10: User can create a task under a goal or milestone, set priority and due date.
- [ ] Task 11: Daily plan shows today's tasks with priority ordering.
- [ ] Task 12: User can toggle task complete; task list updates.

### Checkpoint: Tasks
- [ ] Task CRUD works.
- [ ] Daily plan filters by date.
- [ ] Completion toggle works.

### Phase 5: Analytics
- [ ] Task 13: Dashboard shows total goals, tasks, completed tasks, completion rate.
- [ ] Task 14: Trends show last 7 and 30 days.

### Checkpoint: Analytics
- [ ] Dashboard numbers correct.
- [ ] Trend charts render.

### Phase 6: Polish
- [ ] Task 15: Empty states for goals, tasks, milestones.
- [ ] Task 16: Error handling for API failures.

### Checkpoint: Complete
- [ ] All acceptance criteria met.
- [ ] Ready for review.

### Phase 7: Interface and Adapter Contracts
- [ ] Task 17: Define domain module interfaces for GoalModule, TaskModule, MilestoneModule, DailyPlanModule, AnalyticsModule.
- [ ] Task 18: Define Drizzle adapter implementations for those modules.
- [ ] Task 19: Define server action contracts and DomainError semantics.
- [ ] Task 20: Add pagination to list surfaces.

### Checkpoint: Interfaces
- [ ] Interface contracts defined.
- [ ] Adapters defined.
- [ ] Error semantics defined.
- [ ] Pagination defined.

### Phase 8: Public Landing Page
- [ ] Task 21: Build public landing page at `/` with Hallmark design taste and sign-up and sign-in CTAs.

### Checkpoint: Landing
- [ ] Public landing page renders for visitors.
- [ ] CTA links reach sign-up and sign-in.

### Phase 9: Demo Mode
- [ ] Task 22: Add one-click demo sign-in with seeded demo data.

### Checkpoint: Demo
- [ ] Demo sign-in enters seeded account.
- [ ] Demo data resets on schedule.

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| Auth misconfiguration | High | Test sign-up, sign-in, sign-out in e2e. |
| Date filtering wrong | High | Unit test daily plan with fixed dates. |
| Schema drift | High | Generate migrations from Drizzle schema. |
| Missing error states | Medium | Add error handling to forms and lists. |

## Open Questions
None.
