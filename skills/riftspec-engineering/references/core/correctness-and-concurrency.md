# Core 2 — Correctness, Error Handling & Concurrency

Implements **E2** and **E4**. Prevents silent data corruption, race conditions, duplicate writes, and swallowed exceptions.

---

## 1. Parse at Boundaries & Enforce Invariants

- **Parse, don't just validate:** Validate every external input (HTTP body/query/headers, CLI args, env vars, webhook payloads, queue messages, files read from disk) against an explicit schema at the system boundary and convert it into a trusted typed representation for internal code.
- **Explicit edge cases:** Define behavior explicitly for empty inputs, zero/negative numbers, `null`/`undefined`, Unicode/RTL strings, timezone/DST boundaries, leap years, and max payload sizes before writing code.
- **Pure core, explicit side effects:** Keep business calculations deterministic (inject clocks, random seeds, and I/O handles) so edge cases can be verified cleanly without sleeps or global mocks.

---

## 2. Explicit Error Taxonomy & Propagation

- **Typed, distinguishable errors:** Separate caller/validation errors (permanent, `4xx` / exit `2`), auth/permission errors (`401`/`403`), conflict/precondition errors (`409`/`412`), transient dependency/network failures (retryable), and unexpected internal bugs (`5xx`).
- **Fail fast on permanent errors; retry only transient ones:** Never retry `400`/`401`/`403`/`404`/`422` validation or permission failures. Retry only idempotent operations on transient transport/lock errors (`429`, `503`, connection reset, serialization failure) with bounded attempts and exponential backoff + jitter.
- **Structured context without leaks:** Attach `request_id` / `correlation_id`, operation name, and safe identifiers to internal errors and logs. Return actionable, sanitized messages externally—never raw stack traces, SQL errors, or secrets.
- **No silent swallowing:** Every `catch` block must either recover cleanly with an explicit fallback, wrap and rethrow with context, or log/metric the failure at the boundary—never empty catch blocks.

---

## 3. Idempotency, Concurrency & Cancellation

- **Idempotent writes:** Mutating endpoints and job handlers that may be retried must accept or derive an `Idempotency-Key` from immutable intent, claim it atomically via a unique constraint, reject key reuse with a mismatched payload hash (`409`/`422`), and define deterministic handling for in-flight duplicates.
- **Optimistic concurrency (`409`):** Protect shared mutable records against silent lost updates using version columns, ETags (`If-Match`), or compare-and-swap predicates (`WHERE id = $1 AND version = $2`). Return a clear conflict error when stale.
- **Atomic file & state updates:** Write local state/config files atomically (write temp file in same directory + `fsync` where critical + atomic rename) so mid-write crashes never leave half-written corrupt files.
- **Race-free coordination:** Avoid check-then-act TOCTOU races across filesystem, caches, and databases—push uniqueness, balance, and state-transition invariants into atomic DB constraints/transactions (`INSERT ... ON CONFLICT`, `SELECT ... FOR UPDATE`, atomic counters).
- **Timeouts & cancellation propagation:** Pass explicit deadlines/abort signals (`AbortSignal`, `context.Context`) down every I/O, DB, and subprocess call. Never allow an abandoned client request or hung upstream socket to leak workers or connections indefinitely.
