# Capability Map: Flowstate

| Module id | Responsibility | Depends on |
|---|---|---|
| identity | Accounts, sign-in, sign-out, session management | - |
| goals | Long-term goals, milestones, goal completion | identity |
| tasks | Tasks, daily priorities, completion tracking | identity |
| analytics | Dashboard counts, completion rates, consistency trends | identity, goals, tasks |
| focus | Focus timer, sessions, time tracking | identity, tasks |
| weekly review | Weekly review of goals, due tasks, focus sessions, completion, and carryover | identity, goals, tasks, focus |

Build order: identity → goals → tasks → analytics → focus → weekly review.

MVP scope: identity, goals, tasks, analytics, focus.

Post-MVP extension: weekly review.
