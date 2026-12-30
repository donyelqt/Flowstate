# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary user: a solo knowledge worker planning their own goals, milestones, tasks, and daily work.

The signed-in workspace is a personal tool for one person's own execution system. A visitor to the public site is evaluating whether Flowstate connects goals to daily work before creating an account or trying the demo.

## Product Purpose

Flowstate is a personal execution system. It turns goals into milestones, tasks, and a daily plan, then shows completion rates and trends over time.

It exists because productivity tools list tasks but lose the structure from goals to daily execution. Users end up with stale backlogs and no signal about where momentum is lost.

Success means active goals can sustain a task completion rate above 70 percent, the daily plan lists today's tasks, a new account can sign in, data persists after reload, and the build and tests pass.

## Positioning

Flowstate keeps one traceable chain from goal to milestone to task to daily plan to analytics. Daily work stays anchored to the outcome it serves: tasks belong to a goal, can belong to a milestone, and collect in the daily plan only when due today or earlier and still open. Analytics reports completion rate and 7-day and 30-day created versus completed trends from real user data.

## Operating Context

- Routes: `/`, `/sign-in`, `/sign-up`, and auth-gated `/overview`, `/goals`, `/goals/new`, `/goals/[id]`, `/tasks`, `/tasks/new`, `/daily`, `/analytics`.
- Auth uses Better Auth email and password. A demo sign-in route creates and signs in a demo account with sample data.
- Data lives in Supabase Postgres through Drizzle ORM.
- The app is used on the web at desktop and mobile widths.
- MVP includes identity, goals, tasks, analytics, and focus (focus timer, sessions, time tracking). It excludes notifications and a native mobile app.
- Landing visitors evaluate the product through real product UI, shipped capabilities, and the working demo path.

## Capabilities and Constraints

- Goals have a title, optional description, optional deadline, and active or completed status. Users can create goals, list and filter them by status, view a goal, mark a goal complete, and reopen it.
- Milestones belong to a goal. Users can add milestones and mark them complete or in progress.
- Tasks belong to a goal and may belong to a milestone under that same goal. Tasks have a title, optional description, priority (high, medium, low), optional due date, and completion state.
- The daily plan contains unfinished tasks due today or earlier, ordered by priority.
- Overview shows today's due task count and a short list of today's tasks, plus a glossary of goal, milestone, task, and daily plan.
- Analytics reports total goals, total tasks, completed tasks, completion rate, and 7-day and 30-day created versus completed trends.
- Lists are paginated with limit and offset. Default limit is 20; maximum is 100.
- Server actions validate unknown input with zod and return `ActionResult<T>`; adapters throw `DomainError`.
- No database schema changes are approved by this redesign.

## Brand Commitments

- Product name: Flowstate.
- Voice: plain, direct, functional, and free of hype.
- User-requested navigation direction: signed-in and demo mode should feel like an app with a Vercel-style left sidebar navigation.
- User-requested accent direction: replace the current yellow/amber accent with cyan.
- User-requested landing direction: rebuild the landing as a studio pin-up wall: a 16:10 paper stage with a pinned goal card, milestone stack, today strip, cyan thread, and dark Next bar.
- Landing page uses only real product proof: real product UI, shipped capabilities, and the working demo path. No invented metrics, logos, customer names, or testimonials.

## Visual Direction

The signed-in app and landing use a Studio Pin-Up Wall: cool plaster and card stock, graphite ink, one solid cyan anchor, pinned real product captures, and a single thread linking goal, milestones, and today. No colored gradient washes, glow, or built mock product UI. The wall carries one ambient light falloff and a shared paper grain.

## Evidence on Hand

- Real working product routes and components under `src/app` and `src/components`.
- Real demo account and sample data flow in `src/app/api/auth/demo/route.ts` and `src/server/db/seed.ts`.
- Product PRD in `docs/PRD.md` and specification in `specs/SPEC-flowstate.md`.
- Existing end-to-end tests in `tests/e2e` and unit tests in `tests/unit`.
- No customer logos, testimonials, case studies, press, or measured commercial metrics exist in the repository. Future work must not fabricate them.

## Product Principles

- Keep every task connected to a goal, and to a milestone when one applies.
- Make today's plan the short list of unfinished work due today or earlier, in priority order.
- Show progress from real user data; never invent proof, metrics, or customers.
- Use plain language and quiet defaults so the tool stays out of the way of the work.
- Preserve accessibility and working behavior while changing presentation.

## Accessibility & Inclusion

No product-specific accessibility requirement was confirmed. The web interface ships a skip link, labeled controls, visible focus handling, semantic landmarks, and reduced-motion support.
