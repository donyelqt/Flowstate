# Flowstate

Flowstate is a personal execution system. Users create goals, add milestones, create tasks, plan daily work, track completion, and view basic analytics. MVP includes focus timer and session tracking.

## Quick Start

1. Clone the repository.
2. Install dependencies: `npm install`.
3. Configure environment variables: copy `.env.example` to `.env.local` and fill in the Supabase URL and keys, `DATABASE_URL`, `BETTER_AUTH_SECRET`, and `BETTER_AUTH_URL`.
4. Run the dev server: `npm run dev`.

## Environment

`.env.local` is gitignored. `.env.example` is the safe template. The demo credentials are server-only; defaults are `demo@flowstate.app` / `FlowstateDemo123!` / `Flowstate Demo` with a 24-hour reset window.

`BETTER_AUTH_URL` must match the URL you open the app on. Auth accepts both `http://localhost:3000` and `http://127.0.0.1:3000`.

For local E2E, `DATABASE_URL` can point at a local Postgres instance such as `flowstate-e2e`. Never commit real credentials.

## Demo and end-to-end

1. Sign in with the demo account or use the landing page's `Try demo` action.
2. Build the production bundle and start the server: `npm run build` then `npm run start`.
3. Run E2E: `npm run test:e2e`.

Playwright reuses the running production server when one is available. Otherwise it starts `npm run start` against the existing build, so build before the first E2E run.

## Commands

| Command             | Description              |
| ------------------- | ------------------------ |
| `npm run dev`       | Start development server |
| `npm run build`     | Production build         |
| `npm run lint`      | Lint code                |
| `npm run typecheck` | Type check               |
| `npm test`          | Run unit tests           |

## Architecture

Next.js App Router with React Server Components for pages and client components for interactive forms. Database: Supabase Postgres with Drizzle ORM. Auth: Better Auth with Drizzle adapter. UI: Tailwind CSS with shadcn/ui and Recharts.

## Documentation

- `CAPABILITY-MAP.md`
- `docs/PRD.md`
- `specs/SPEC-flowstate.md`
- `docs/decisions/` (ADRs)
- `tasks/plan.md`, `tasks/todo.md`

## Contributing

See `tasks/todo.md` for the task list and checkpoints.
