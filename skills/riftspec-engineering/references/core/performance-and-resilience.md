# Core 6 — Performance, Resilience & Backpressure

Implements **E4** and **E6**. Prevents unbounded resource failures by default and protects services under downstream failure or load spikes.

---

## 1. Resource Bounds & Performance Hygiene (By Construction)

- **Bound everything:** Put explicit upper bounds on request body size, batch size, recursion depth, in-memory caches (LRU/TTL), queue depth, concurrency fan-out, child processes, and file descriptors. Never read unbounded streams or full tables into memory.
- **Eliminate classic data-access traps:** Prevent N+1 queries (batch/join/dataloader), index high-selectivity filter and foreign-key columns, avoid `SELECT *` on hot paths, and stream large exports/imports instead of buffering whole payloads.
- **Cache with explicit invalidation:** Every cache must declare its owner, key schema, TTL, max size, stampede protection (single-flight/coalescing), and invalidation trigger. Never cache user-private or cross-tenant data under a shared non-tenant-scoped key.

---

## 2. Resilience, Timeouts & Backpressure

- **Timeouts on every external hop:** Set explicit connect and read/total timeouts on every HTTP call, DB query, lock acquisition, and subprocess (`timeout <seconds>`).
- **Retries with backoff, jitter & budgets:** Retry only idempotent operations on transient failures using exponential backoff + full jitter and a hard retry cap. Never create retry storms across nested service hops.
- **Circuit breakers & bulkheads:** Isolate flaky downstream dependencies behind circuit breakers and separate concurrency pools so one slow partner cannot exhaust threads or sockets for unrelated endpoints.
- **Graceful degradation & backpressure:** When overloaded, shed load fast with `429 Too Many Requests` / `503 Service Unavailable` + `Retry-After` rather than letting queues grow until OOM.

---

## 3. Benchmarking & Iterative Tuning

Never optimize hot paths, concurrency thresholds, or query plans by guesswork: capture a reproducible baseline first, and use the standalone **`riftspec-optimization-loop`** skill (`skills/riftspec-optimization-loop/SKILL.md`) whenever running multi-cycle measure-change-verify tuning toward a target metric.
