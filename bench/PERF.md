# Measure 300-VU task and milestone load before and after

Date: 2026-12-28
Baseline run commit: `55cc5c0`
Baseline run scripts: `8ee0007`
Environment: production Next build on localhost:3101, local Postgres 17, k6 v2.2.0, one goal, one iteration per VU.

Claim: 100-VU waves complete 300-VU task and milestone runs with 100% checks and 0 refused connections. Instant 300-VU runs fail the thresholds with 17-20% HTTP failures and 52-61 refusals.

The app code is the same in both runs. The difference is the k6 load profile.

## Before vs after: milestone waves 300

The Baseline run results table below was measured on `55cc5c0` (old lock path). This is the headline before/after chain for milestone creates with the same 300-VU, 100-VU-wave harness.

| Stage                 | Commit           | Implementation                                          | Runs          | p95 per run (ms)                       | p95 median | Checks     |
| --------------------- | ---------------- | ------------------------------------------------------- | ------------- | -------------------------------------- | ---------- | ---------- |
| Before                | `55cc5c0`        | lock goal row, read MAX(order), insert                  | 5             | 776.93, 832.69, 902.07, 926.51, 1220   | 902.07ms   | 300/0 each |
| Intermediate          | `cca7bea` (#234) | no row lock, insert-select, retry 23505                 | 5             | 371.70-487.61 range                    | 409.66ms   | 300/0 each |
| Same-session baseline | `c144760`        | same no-lock path                                       | 5 interleaved | 393.65, 470.47, 478.99, 479.27, 614.38 | 478.99ms   | 300/0 each |
| After (interleaved)   | `9844935` (#236) | coalesce concurrent same-goal adds, one owned CTE batch | 5 interleaved | 208.73, 216.92, 232.59, 247.81, 261.84 | 232.59ms   | 300/0 each |
| After (fresh main)    | `6eb6a4f` (main) | same code as `9844935`                                  | 5             | 188.11, 212.19, 242.80, 251.16, 294.99 | 242.80ms   | 300/0 each |

Speedups:

- `902.07 / 232.59 = 3.88x` (old baseline vs interleaved batch median).
- `902.07 / 242.80 = 3.72x` (old baseline vs fresh main median).
- Strict same-session A/B: `478.99 / 232.59 = 2.06x`. Raw interleaved JSONs are at `$env:TEMP\opencode\milestone-hillclimb\interleave-*.json`; fresh main at `headtohead-milestones-r*.json`. Old `902.07ms` runs come from the Baseline run results table below.
- Tasks code did not change. Task waves moved from `326.86ms` (old session) to `387.30ms` (fresh main run), so do not claim task speedup.
- All wave runs above passed with 300/0 checks and 0 HTTP failures. Instant 300 failures in the Baseline run results table are the connection-burst load profile, not app-code regressions.

## Root cause and fix: milestone latency

Root cause: fan-in on one goal. A 100-VU wave sends many concurrent `addMilestone` calls to the same `goal_id`. The old path locked the goal row, read `MAX(order)`, and inserted, so concurrent creates serialized on the lock. Removing the lock exposed the next bottleneck: every request still ran its own ownership check and its own insert-select computing `MAX(order) + 1`. Collisions on the unique index `(goal_id, order)` threw `23505`, and retries added more round trips plus a `setTimeout(0)` event-loop yield.

Fix chain:

1. `cca7bea` (#234): remove the row lock. Use one insert-select and retry `23505`. Parallelized writes: `902.07ms` to `409.66ms` p95.
2. Remove the retry `setTimeout(0)` yield: retry immediately instead of paying timer delay.
3. Single owned CTE (H2): check ownership and insert in one statement using `owned_id` as the unowned sentinel.
4. `9844935` (#236): coalesce concurrent same-user/same-goal adds in a 5ms window. Grouped requests run one CTE with `jsonb_to_recordset`: `owned_goal` checks ownership once, `next_order` computes `MAX + 1` once, and all rows insert with contiguous `start + idx` offsets. A `23505` retries the whole batch.

Effect: 100 same-goal adds collapse from 100 insert attempts to one batch insert. Probe: 100 sequential adds took `499-629ms`; one batch insert took `7-15ms`. A 300-request wave flushed in roughly 12 groups of about 30 rows, not 300 DB writes. Interleaved p95 went from `478.99ms` to `232.59ms`; server CPU per wave went from `1.80-2.78s` to `0.97-1.19s`.

Remaining bottleneck: the Next.js route/request floor. A no-DB noop at 100 VUs measured `200-430ms` p95. Current milestone p95 `232.59ms` sits inside that band, so further DB-side changes cannot reach 100x. Batching only helps concurrent same-user/same-goal traffic, and adds up to 5ms latency to an isolated add.

## Baseline run results (55cc5c0, old lock path)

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

## Baseline run root cause: instant 300 connection burst

The instant 300 runs open 300 connections at once. The failed requests are TCP refusals, not HTTP 5xx. The refusals land in the first seconds of each run. A 100-VU instant run passes. The wave runs have 0 refusals.

The local Next/Node accept path dropped part of the simultaneous burst. The app and DB did not return the errors. This is inferred from the refusal pattern and the 100/wave controls, not from a profiler. The limiter is the simultaneous connection burst, not the query path.

## Solution

`bench/k6/tasks.js` and `bench/k6/milestones.js` split runs above 100 VUs into 100-VU waves 10s apart. 100 VUs stays one wave. Each VU runs one iteration. Teardown still checks the task total or deletes the goal. This is PR 231 and PR 232.

The fix changes the load profile. It does not increase simultaneous connection capacity. If 300 simultaneous connections is a real requirement, tune the reverse proxy or Node backlog, or run multiple instances. That is a separate infrastructure change.

## Latency note

The old milestone path locked the goal row, read MAX(order), and inserted, so concurrent creates serialized. The shipped fix removes that lock and retries the unique violation. The app-level result is in the ledger below. The old 902.07ms median is from the five alternating wave runs; the 409.66ms median is from five production 300-wave runs of the shipped code. A per-goal counter column is no longer proposed: the retry insert-select removes the serialization without a schema migration. The common path is one ownership select plus one insert-select. The retry costs a 23505 attempt, which the unique index makes rare.

## App-level milestone ledger

Production build, local Postgres, one goal, 300 VUs in 100-VU waves 10s apart, five runs per version. p95 median with range. The old row is the alternating harness baseline. The candidate rows are production runs of each implementation.

| Version                                                              | Queries | Goal-row lock | p95 median (range)         | Harness                                          | Verdict                                      |
| -------------------------------------------------------------------- | ------- | ------------- | -------------------------- | ------------------------------------------------ | -------------------------------------------- |
| Old: lock the goal row, read MAX(order), insert                      | 3       | yes           | 902.07ms (776.93-1220ms)   | 5/5 waves, 100% checks                           | baseline                                     |
| Candidate 1: lock the goal row, raw insert-select with MAX + 1       | 2       | yes           | 796.49ms (696.15-918.72ms) | 9/9                                              | rejected: about 13% better, still serialized |
| Shipped: ownership check, raw insert-select with MAX, retry on 23505 | 2       | no            | 409.66ms (371.70-487.61ms) | 9/9, 5/5 clean, 100% checks, 0 failed, 0 refused | kept                                         |

The shipped version is about 55% below the old median and about 2x candidate 1. It trades a rare retry for removing the per-goal lock. The unique index `milestones_goal_order_unique` is the correctness guard; the retry is the concurrency guard. A foreign-key violation maps to NOT_FOUND; a missing insert-select row maps to DATABASE_ERROR. The unit tests cover the retry and the missing-row path. The real-DB harness covers 50 concurrent adds, two goals, 20 goals, a gap after deletion, and non-owner rejection.

The intermediate 2-statement file is saved at `$env:TEMP\opencode\milestones-2stmt.ts`; it was not merged.

## Batch milestone ledger

Follow-up on `c144760`: coalesce concurrent milestone adds for the same user and goal inside one server process. Requests wait up to 5ms, then one CTE checks ownership and inserts the whole batch with `jsonb_to_recordset`. A unique order conflict retries the whole batch. The single-statement CTE replaces the separate ownership select and insert-select; the retry path no longer yields the event loop.

Production build, local Postgres, one goal, 300 VUs in 100-VU waves 10s apart, 5 interleaved A/B pairs on the same machine. All runs had 303 requests, 300/0 checks, 0 HTTP failures, and no leaked `bench-user` goals.

| Version                                                           | Statements per request/group | p95 median (range)              | Latency median | Server CPU per run | Verdict        |
| ----------------------------------------------------------------- | ---------------------------- | ------------------------------- | -------------- | ------------------ | -------------- |
| Baseline `c144760` (ownership select + insert-select per request) | 2 per request                | 478.99ms (393.65-614.38ms)      | 357.16ms       | 1.80-2.78s         | baseline       |
| Candidate H2 (single owned CTE, no batch)                         | 1 per request                | 336.97ms (299.18-571.51ms, n=3) | 259.79ms       | not recorded       | not kept alone |
| Shipped `9844935` (5ms batch window, one CTE per user+goal group) | 1 per user+goal group        | 232.59ms (208.73-261.84ms)      | 188.14ms       | 0.97-1.19s         | kept           |

The batched version cuts interleaved p95 median by 51% and median latency by 47% against `c144760`. That is about 3.9x below the original 902.07ms p95 median, and about 2x below the previous 409.66ms ledger value from a different session. The local Next route floor with no DB work measured p95 200-430ms at 100 VUs, so this result is already within the framework overhead band. A 100x p95 reduction is not reachable by DB-side changes alone; it needs a different server/runtime or load profile.

Rejected: advisory/row locks, pool sizes 2/4/6 (slower in probes), and 0ms/2ms batch windows (no consistent win over 5ms; 0 and 5 tied in 4 interleaved rounds). The single-statement CTE maps unowned goals to NOT_FOUND via 0 rows, foreign-key errors to NOT_FOUND, and missing inserted rows or count mismatch to DATABASE_ERROR. Unique conflicts retry. Real-DB checks cover 50 concurrent adds plus a temporary two-client 120-add race with contiguous orders 0..119 and owner/intruder isolation. Decision trail: `$env:TEMP\opencode\decisions-milestone-hillclimb.tsv`.

## Head-to-head on current main: Tasks vs Milestones

Same production build (`b986a4b`, code equals `9844935`), same server, local Postgres, 300 VUs in 100-VU waves 10s apart, one goal, 5 alternating runs per script. All runs had 300/0 checks, 0 HTTP failures, exit 0, and no leaked `bench-user` goals.

| Script                 | Requests | p95 median (range)         | Latency median | Server CPU per run | Verdict              |
| ---------------------- | -------- | -------------------------- | -------------- | ------------------ | -------------------- |
| Tasks (waves 300)      | 307      | 387.30ms (337.78-637.92ms) | 317.92ms       | 1.42-2.30s         | current head-to-head |
| Milestones (waves 300) | 303      | 242.80ms (188.11-294.99ms) | 174.50ms       | 0.98-1.47s         | current head-to-head |

Milestones are now 37% lower on p95 and 45% lower on median latency than Tasks on this build. Against the old `55cc5c0` table above (different session), Tasks moved from 326.86ms to 387.30ms p95 and Milestones moved from 902.07ms to 242.80ms p95. Use the interleaved baseline-vs-batch ledger above for the strict milestone A/B; the old-vs-current task rows are context, not a controlled pair.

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

## App-level reproduction

Build and start one implementation at a time on port 3101 with `BENCH_ENABLED=1` and `BENCH_SECRET=local-bench_secret`. Use the current waves script `bench/k6/milestones.js` with `VUS=300`. For the batch version compare `c144760` with `9844935`: the interleaved baseline is 478.99ms median p95 and the shipped result is 232.59ms median p95. The original ledger compared parent `6adff17` at 902.07ms with merge `cca7bea` at 409.66ms. The intermediate 2-statement run is recorded in the ledger, but its file is not in the repo.

## Limits

Single local production instance, one goal, 300 total requests over about 30s with waves. This is not 300 simultaneous connections. Dev mode is slower: at 100 VUs, tasks p95 was about 805ms in dev versus about 260-327ms in production. Use the production build for gates. There is no CI load gate yet.
