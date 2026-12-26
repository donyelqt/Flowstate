# ADR-002: Use Supabase Postgres with Drizzle ORM and Better Auth with Drizzle adapter for data and auth

## Status
Accepted

## Date
2026-12-26

## Context
The project needs a managed PostgreSQL database, type-safe database access, and authentication. Options included Prisma, raw SQL, and Supabase Auth. The team needs schema migrations, query type safety, and an auth flow that integrates with the same database.

## Decision
Use Supabase Postgres as the database. Use Drizzle ORM for schema, migrations, and queries. Use Better Auth for sign-in and session cookies. Configure Better Auth's database adapter to use Supabase Postgres via Drizzle.

## Alternatives Considered

### Prisma
- Pros: Mature, type-safe.
- Cons: More setup for the auth adapter.
- Rejected: Drizzle integrates directly with Supabase Postgres.

### Raw SQL
- Pros: Full control.
- Cons: No type-safe query layer.
- Rejected: Too much boilerplate for schema and queries.

### Supabase Auth
- Pros: Managed.
- Cons: The team already chose Better Auth for session handling.
- Rejected: Duplicate auth systems.

## Consequences
- Schema and migrations are managed by Drizzle.
- Queries are type-safe.
- Auth and data share the same Postgres database.
- The team needs Drizzle and Better Auth knowledge.
