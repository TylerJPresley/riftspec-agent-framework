---
name: riftspec-diagnosing-bugs
description: "Reproduce bugs in a fast loop, find root cause, and fix — use when a test fails, a bug is reported, or observed behavior differs from what the spec describes."
---

# Diagnosing bugs

Intent: a bug is fixed at its root cause across its entire bug class, and a regression test keeps it fixed.

## When to use
- A test fails, a bug is reported, or observed behavior differs from the spec.
- Before changing code to make a failure go away.

## How to work
1. **Verify baseline health first:** Check whether the existing build and test suite pass on a clean baseline before attributing a failure to your change or forming a hypothesis.
2. **Build a fast feedback loop:** Create one deterministic command that reproduces only the failure in seconds, saved so it runs identically on every attempt.
3. **Treat reproduction contradictions as evidence:** If the user reports a symptom your run does not reproduce, never reframe or dismiss their report ("must be stale SHA", "must be a flake"). Catalogue what differs between environments (TTY vs. pipe, shell, env vars, leftover state, build artifacts) before forming a hypothesis.
4. **Minimize the reproduction:** Shrink to the smallest input, path, and state that still exhibits the failure. When the bug is a regression across commits, run `git bisect` with the fast reproduction command to pinpoint the introducing commit.
5. **Observe actual state and inputs:** Read real outputs, real inputs, and persistent state—including caches, temp files, session state, queues, or DB rows left behind by prior runs. Before blaming an external system (model, API, library), inspect the exact outbound payload it received.
6. **Name the failing assumption:** Pinpoint the exact line where actual state and expected state first diverge. For multi-round bugs, park hypotheses and ruled-out causes in an investigation note under `_internal/scratch/` so you never lose context across attempts.
7. **Instrument data values, not just code paths:** Form one hypothesis and log actual payloads, return values, and state at 2–3 decision points where it makes a testable prediction ("most non-trivial bugs are correct code processing wrong data"). Confirm the test command captures that output before running.
8. **Check scope escalation before editing:** Route `3–6` bounded code/test files (or `<= 2` modified existing test assertions for a bugfix with no architectural, contract, permission, or blueprint shift) to `Quick Change`; escalate `> 6` files, `> 2` modified existing test assertions, or any change touching architecture, blueprints, public interfaces, rules, permissions, or limits to `Planned Work` (`_internal/plans/<slug>.md` + `.criteria`) before editing.
9. **Fix root cause + sibling bug-class sweep:** Edit only after data confirms the cause. Inspect sibling call paths for the same flaw and fix the entire bug class. Remove temporary instrumentation after applying the fix.
10. **Two-strike architectural halt:** If two fix attempts on the same cause fail to resolve the failure, stop immediately instead of shotgun-patching a third time. Question the underlying assumption, architecture, or plan, and escalate with the failing output (to `riftspec-planner` for re-planning or to the Owner with `CONFLICT`).
11. **Lock with a regression test & fresh verification:** Write a regression test that fails before the fix and passes after it on the real execution path. Re-run the reproduction command, the regression test, and `node gate.mjs` (or affected tests) *after the last edit* and cite fresh exit codes.

## References
- `references/feedback-loops.md`
