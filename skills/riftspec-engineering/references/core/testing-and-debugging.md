# Core 5 — Testing Craft & Repro-First Bug Diagnosis

Implements **E5**. Combines boundary-first verification discipline with fast-feedback root-cause debugging so bugs are fixed across their entire bug class and stay fixed.

---

## 1. Testing Strategy & Real-Boundary Discipline

- **Test public behavior, not private wiring:** Assert observable outputs, state transitions, error codes, and side effects at the module's public boundary. Never assert internal helper call counts that break on harmless refactors.
- **Right test layer for the risk:**
  - **Unit tests:** Pure domain logic, parsers, state machines, validators, edge cases (fast, deterministic, zero I/O).
  - **Real-boundary integration tests:** Database queries/migrations/constraints (against real SQLite/Postgres), HTTP routers/auth middleware, CLI subprocesses (`execFileSync`), and filesystem locking/atomic writes.
  - **Contract / schema & property tests:** Public API schemas, wire formats, serialization round-trips, and invariant fuzzing for parsers or financial math.
- **Mock only external third-party boundaries:** Drive the real internal execution path. Mock only external network APIs, third-party SaaS endpoints, or hardware boundaries—never mock the module or SQL query being verified.
- **Determinism & isolation:** Inject clocks, random seeds, temp directories (`os.tmpdir()`, cleaned up on exit), and ephemeral ports (`0`). Ban arbitrary `sleep()` waits—poll conditions with bounded deadlines or await explicit signals.
- **Mutation & negative cases:** Include explicit negative/failure cases (invalid auth, cross-tenant denial, malformed input, partial failure, conflict) and mutate production logic once during TDD to verify the new test actually fails on regression.

---

## 2. Fast-Feedback Bug Diagnosis Procedure

Use whenever a test fails, a bug is reported, or observed behavior differs from the spec—**before** changing code to make a failure go away:

1. **Verify baseline health first:** Check whether the existing build and test suite pass on a clean baseline before attributing a failure to your change or forming a hypothesis.
2. **Build a fast deterministic feedback loop:** Create one command that reproduces *only* the failure in seconds (pinning inputs, seed, clock, and environment), capturing the distinguishing signal (exit code, asserted value, logged line) so every run answers one question honestly.
3. **Treat reproduction contradictions as evidence:** If the user reports a symptom your run does not reproduce, never dismiss or reframe it ("must be stale SHA", "must be a flake"). Catalogue what differs between environments (TTY vs. pipe, shell, env vars, leftover state, build artifacts) before hypothesizing.
4. **Minimize & bisect:** Shrink to the smallest input, path, and state that still fails. For regressions across commits, run `git bisect` with the fast reproduction command to pinpoint the introducing commit.
5. **Observe actual state and inputs:** Read real outputs, inputs, and persistent state—including caches, temp files, session state, queues, or DB rows left behind by prior runs. Before blaming an external system (model, API, library), inspect the exact outbound payload it received.
6. **Name the failing assumption:** Pinpoint the exact line where actual state and expected state first diverge. For multi-round bugs, park hypotheses and ruled-out causes in `_internal/scratch/` so context is never lost across attempts.
7. **Instrument data values, not just code paths:** Form one hypothesis and log actual payloads, return values, and state at 2–3 decision points where it makes a testable prediction ("most non-trivial bugs are correct code processing wrong data"). Confirm the test command captures that output before running.
8. **Check scope escalation before editing:** Route `3–6` bounded code/test files (or `<= 2` modified existing test assertions for a bugfix with no architectural, contract, permission, or blueprint shift) to `Quick Change`; escalate `> 6` files, `> 2` modified test assertions, or any architectural/blueprint/interface/permission/limit change to `Planned Work` (`_internal/plans/<slug>.md` + `.criteria`) before editing.
9. **Fix root cause + sibling bug-class sweep:** Edit only after data confirms the cause. Inspect sibling call paths for the same flaw and fix the entire bug class. Remove temporary instrumentation after applying the fix.
10. **Two-strike architectural halt:** If two fix attempts on the same cause fail, stop immediately instead of shotgun-patching a third time. Question the underlying assumption, architecture, or plan, and escalate with failing output (`riftspec-planner` or `CONFLICT` to the Owner).
11. **Lock with a permanent regression loop:** Turn the reproduction into a regression test that fails before the fix and passes after it on the real execution path. Keep the reproduction command in the commit message or plan, re-run the reproduction, regression test, and `node gate.mjs` *after the last edit*, and cite fresh exit codes.
