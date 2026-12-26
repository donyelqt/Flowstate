# ADR-003: Use Tailwind CSS with shadcn/ui and Recharts for UI and analytics

## Status
Accepted

## Date
2026-12-26

## Context
The product direction is dark-first minimal editorial. The UI needs reusable components, consistent spacing, and accessible forms. Analytics need charts for dashboard counts and trends.

## Decision
Use Tailwind CSS with shadcn/ui for the UI. Use Recharts for analytics charts.

## Alternatives Considered

### Material UI
- Pros: Rich component set.
- Cons: Heavier and less aligned with dark-first editorial.
- Rejected: shadcn/ui is lighter and themeable.

### Custom CSS
- Pros: Full control.
- Cons: High maintenance cost.
- Rejected: Tailwind plus shadcn/ui reduces duplication.

### Chart.js
- Pros: Simple.
- Cons: Less suitable for the required trend and comparison views.
- Rejected: Recharts supports the needed chart types with less code.

## Consequences
- UI is built from Tailwind utilities and shadcn/ui components.
- Analytics charts are built with Recharts.
- The design system is centralized in tokens and components.
