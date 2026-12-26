# Flowstate

Flowstate is a personal execution system. Users create goals, add milestones, create tasks, plan daily work, track completion, and view basic analytics. MVP excludes focus timer and session tracking.

## Quick Start

1. Clone the repository.
2. Install dependencies: `npm install`.
3. Configure environment variables described in `specs/SPEC-flowstate.md` (Supabase URL and keys).
4. Run the dev server: `npm run dev`.

## Commands

| Command | Description |
| ------- | ----------- |
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run lint` | Lint code |
| `npm run typecheck` | Type check |
| `npm test` | Run unit tests |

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
