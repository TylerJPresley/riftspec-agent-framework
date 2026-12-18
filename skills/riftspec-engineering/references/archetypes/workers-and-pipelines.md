# Archetype Adapter — Workers, Queues & Data Pipelines

Load alongside `references/core/*` when building async job workers, message consumers, scheduled tasks, or ETL/batch data pipelines.

---

## 1. Delivery Guarantees & Transactional Outbox

- **Assume at-least-once delivery:** Design every consumer and pipeline step to be **idempotent** (deduplication key, `INSERT ... ON CONFLICT DO NOTHING`, or conditional state transition) so redelivered messages never double-charge, double-email, or duplicate rows.
- **Transactional outbox:** When a database commit must publish an event or enqueue a job, write the event row inside the **same DB transaction** and relay it via a worker/CDC publisher—never publish to a queue before commit or silently lose events if the broker blinks right after commit.
- **Schema contracts on messages:** Include explicit `event_version`, `event_id`, `correlation_id`, and `occurred_at` (UTC ISO-8601) in every message envelope so consumers evolve safely and failures trace back to the originating request.

---

## 2. Visibility Timeouts, Retries, DLQs & Poison Pills

- **Visibility / lease timeouts:** Set queue visibility timeouts comfortably above p99 processing time (or renew leases via heartbeats) so slow valid jobs aren't prematurely redelivered to a second worker.
- **Separate transient from poison pills:** Retry transient failures with exponential backoff + jitter up to a strict `max_attempts` cap; route schema-invalid or permanently failing messages straight to a **Dead-Letter Queue (DLQ)** with error reason and original payload metadata—never loop a poison pill forever.
- **Alert & replay tooling:** Alert on non-zero DLQ growth and provide a safe, bounded replay command (dry-run supported) so operators recover cleanly after deploying a fix.

---

## 3. Batch Pipelines, Checkpointing & Backfills

- **Resumable, chunked processing:** Process large datasets in bounded batches with durable cursor checkpoints so crashes resume cleanly instead of restarting from row 0 or holding giant transactions.
- **Throttled backfills:** Run historical backfills on isolated worker pools/rate limits so they never starve live user traffic or saturate primary DB replicas.
- **Single-runner cron locks:** Guard scheduled jobs with distributed leases/fencing tokens so overlapping runs or multi-replica deployments never execute the same window twice.
- **Graceful worker drain:** On `SIGTERM`, stop polling new messages immediately, finish active jobs within the shutdown grace period, or nack/release leases cleanly before exiting.
