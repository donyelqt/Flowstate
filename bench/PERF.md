# Measure 300-VU task and milestone load before and after

Date: 2026-12-28
Commit under test: 55cc5c0
Before scripts: 8ee0007
Environment: production Next build on localhost:3101, local Postgres 17, k6 v2.2.0, one goal, one iteration per VU.

Claim: 100-VU waves complete 300-VU task and milestone runs with 100% checks and 0 refused connections. Instant 300-VU runs fail the thresholds with 17-20% HTTP failures and 52-61 refusals.

The app code is the same in both runs. The difference is the k6 load profile.

## Results

Five alternating runs per side per script. Median and range in parentheses.

| Script     | Mode        | Runs | Exit    | Checks               | HTTP failed          | Refused    | p95 median (range)      |
| ---------- | ----------- | ---- | ------- | -------------------- | -------------------- | ---------- | ----------------------- |
| Tasks      | Instant 300 | 5    | 107 all | 85.33% (79.33-99.33) | 14.37% (0.65-20.26)  | 44 (2-62)  | 894.82ms (809.72-1140)  |
| Tasks      | Waves 300   | 5    | 0 all   | 100%                 | 0%                   | 0          | 326.86ms (282.46-435.8) |
| Milestones | Instant 300 | 5    | 99 all  | 80.66% (79.66-82.66) | 19.14% (17.16-20.13) | 58 (52-61) | 1.87s (1.73-2.4)        |
| Milestones | Waves 300   | 5    | 0 all   | 100%                 | 0%                   | 0          | 902.07ms (776.93-1220)  |

Full runs:

| Tag           | Script            | Exit | Checks | HTTP failed | Refused | p95      |
| ------------- | ----------------- | ---- | ------ | ----------- | ------- | -------- |
| b1-tasks      | tasks-before      | 107  | 79.33% | 20.26%      | 62      | 1.14s    |
| a1-tasks      | tasks-wave        | 0    | 100%   | 0%          | 0       | 379.69ms |
| b1-milestones | milestones-before | 99   | 80.66% | 19.14%      | 58      | 2.00s    |
| a1-milestones | milestones-wave   | 0    | 100%   | 0%          | 0       | 776.93ms |
| b2-tasks      | tasks-before      | 107  | 85.33% | 14.37%      | 44      | 852.04ms |
| a2-tasks      | tasks-wave        | 0    | 100%   | 0%          | 0       | 326.86ms |
| b2-milestones | milestones-before | 99   | 79.66% | 20.13%      | 61      | 1.87s    |
| a2-milestones | milestones-wave   | 0    | 100%   | 0%          | 0       | 1.22s    |
| b3-tasks      | tasks-before      | 107  | 80.33% | 19.28%      | 59      | 809.72ms |
| a3-tasks      | tasks-wave        | 0    | 100%   | 0%          | 0       | 435.8ms  |
| b3-milestones | milestones-before | 99   | 82.66% | 17.16%      | 52      | 2.40s    |
| a3-milestones | milestones-wave   | 0    | 100%   | 0%          | 0       | 926.51ms |
| b4-tasks      | tasks-before      | 107  | 90.33% | 9.47%       | 29      | 894.82ms |
| a4-tasks      | tasks-wave        | 0    | 100%   | 0%          | 0       | 289.84ms |
| b4-milestones | milestones-before | 99   | 80.33% | 19.47%      | 59      | 1.73s    |
| a4-milestones | milestones-wave   | 0    | 100%   | 0%          | 0       | 832.69ms |
| b5-tasks      | tasks-before      | 107  | 99.33% | 0.65%       | 2       | 1.00s    |
| a5-tasks      | tasks-wave        | 0    | 100%   | 0%          | 0       | 282.46ms |
| b5-milestones | milestones-before | 99   | 81.00% | 18.81%      | 57      | 1.85s    |
| a5-milestones | milestones-wave   | 0    | 100%   | 0%          | 0       | 902.07ms |

## Root cause

The instant 300 runs open 300 connections at once. The failed requests are TCP refusals, not HTTP 5xx. The refusals land in the first seconds of each run. A 100-VU instant run passes. The wave runs have 0 refusals.

The local Next/Node accept path dropped part of the simultaneous burst. The app and DB did not return the errors. This is inferred from the refusal pattern and the 100/wave controls, not from a profiler. The limiter is the simultaneous connection burst, not the query path.

## Solution

`bench/k6/tasks.js` and `bench/k6/milestones.js` split runs above 100 VUs into 100-VU waves 10s apart. 100 VUs stays one wave. Each VU runs one iteration. Teardown still checks the task total or deletes the goal. This is PR 231 and PR 232.

The fix changes the load profile. It does not increase simultaneous connection capacity. If 300 simultaneous connections is a real requirement, tune the reverse proxy or Node backlog, or run multiple instances. That is a separate infrastructure change.

## Latency note

After p95 is about 327ms for tasks and 902ms for milestones. The milestone path is slower. `addMilestoneLocked` locks the goal row, reads MAX(order), and inserts, so concurrent creates serialize. This is inferred from the code and the task/milestone gap, not a failing assertion. A per-goal counter column updated atomically before insert is the proposed next fix. It needs a schema migration and an adapter change, so it is not in this doc. No gain is claimed until it is measured.

## Reproduce

Build and start production:

```powershell
npm run build
$env:BENCH_ENABLED='1'
$env:BENCH_SECRET='local-bench_secret'
node node_modules/next/dist/bin/next start -p 3101
```

Run the after scripts:

```powershell
$env:BENCH_BASE_URL='http://127.0.0.1:3101'
$env:BENCH_SECRET='local-bench_secret'
$env:VUS='300'
k6 run bench/k6/tasks.js
k6 run bench/k6/milestones.js
```

Run the before scripts. Save the pre-wave versions from 8ee0007 outside the repo:

```powershell
git show 8ee0007:bench/k6/tasks.js > $env:TEMP\tasks-before.js
git show 8ee0007:bench/k6/milestones.js > $env:TEMP\milestones-before.js
$env:VUS='300'
k6 run $env:TEMP\tasks-before.js
k6 run $env:TEMP\milestones-before.js
```

Clean bench-user goals between runs. Expected: before exits 107 or 99 with failed thresholds. After exits 0 with 100% checks and 0 refusals.

## Limits

Single local production instance, one goal, 300 total requests over about 30s with waves. This is not 300 simultaneous connections. Dev mode is slower: at 100 VUs, tasks p95 was about 805ms in dev versus about 260-327ms in production. Use the production build for gates. There is no CI load gate yet.
