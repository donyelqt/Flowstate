# PRD: Flowstate

## Problem
Productivity tools list tasks but lose the structure from goals to daily execution. Users end up with stale backlogs and no signal about where momentum is lost.

## Goals
Turn goals into milestones into tasks.
Plan daily work from priorities and due dates.
Show completion rates and trends.
Identify overloaded schedules and recurring delays.
Run focus sessions against tasks and track time per task.

## Non-goals
No notifications in MVP.
No mobile native app.

## User stories
As a user, I can create a goal with a title and description.
As a user, I can add milestones to a goal.
As a user, I can create a task under a goal or milestone.
As a user, I can set task priority and due date.
As a user, I can view a daily plan with today's tasks.
As a user, I can mark tasks complete.
As a user, I can view dashboard counts and completion rates.
As a user, I can start a focus session on a task.
As a user, I can stop the active focus session.
As a user, I can see time tracked per task.

## Success metrics
Task completion rate above 70 percent for active goals.
Daily plan lists today's tasks.
Sign-in works for a new account.
Data persists after reload.
Focus session start and stop work against an owned task.
Tracked time equals the sum of completed focus session durations.
Build passes.
Tests pass.

## Weekly review (post-MVP)

### Goals
Turn one Monday-Sunday week of goals, tasks, and focus sessions into a clear review.
Show what was due, what was completed, where focus time went, and what still needs carrying forward.

### User stories
As a user, I can open a weekly review for the current week.
As a user, I can move to the previous or next week and return to the current week.
As a user, I can see focus time, completed sessions, tasks due, completed due tasks, and completion rate for the week.
As a user, I can see goal-level progress and focus time for the week.
As a user, I can see open tasks due by the week end and carry them forward.

### Success metrics
Weekly review opens on the current Monday-Sunday week.
Previous and next week links shift by seven days.
Weekly focus time equals completed focus sessions started in the selected week.
Open tasks due by week end are listed.
Weekly review is reachable from navigation and respects focus lock.
