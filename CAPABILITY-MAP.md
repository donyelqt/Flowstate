# Capability Map: Flowstate

| Module id | Responsibility | Depends on |
|---|---|---|
| identity | Accounts, sign-in, sign-out, session management | — |
| goals | Long-term goals, milestones, goal completion | identity |
| tasks | Tasks, daily priorities, completion tracking | identity |
| analytics | Dashboard counts, completion rates, consistency trends | identity, goals, tasks |
| focus | Focus timer, sessions, time tracking | identity, tasks |

Build order: identity → goals → tasks → analytics → focus.

MVP scope: identity, goals, tasks, analytics.
Non-MVP: focus.
