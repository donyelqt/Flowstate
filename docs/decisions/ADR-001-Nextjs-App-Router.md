# ADR-001: Use Next.js App Router with React Server Components for pages and client components for interactive forms

## Status
Accepted

## Date
2026-12-26

## Context
The project needs a web frontend for a personal execution system. Pages are mostly read-only, such as lists, dashboards, and the daily plan. Forms, such as create goal, create task, and sign in, need interactivity, local state, and validation feedback. Server Actions can handle mutations, but the UI split between server components and client components is needed to keep pages simple and forms responsive.
Next.js is chosen because it enables faster development iteration and ease of deployment with Vercel.

## Decision
Use Next.js App Router with React Server Components for pages and layouts. Use client components for interactive forms and controls that require state, event handlers, or browser APIs.

## Alternatives Considered

### All server components
- Pros: Simpler mental model.
- Cons: Forms with state and validation need a client boundary.
- Rejected: Pages would become less composable.

### All client components
- Pros: Uniform.
- Cons: Pages need data fetching and rendering on the server for performance.
- Rejected: Pages would re-fetch data on every navigation.

## Consequences
- Pages can fetch data and render on the server.
- Forms are interactive and manage local state.
- Server Actions handle mutations.
- The boundary between server and client is explicit and testable.
- Vercel provides one-click deployment for the Next.js app.
