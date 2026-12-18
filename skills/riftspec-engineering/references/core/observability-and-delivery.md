# Core 7 — Observability, Operations & Safe Delivery

Implements **E7**. Ensures systems can be diagnosed rapidly in production and deployed or rolled back without dropping traffic or corrupting data.

---

## 1. Telemetry First (Logs, Metrics & Traces)

Design observability around the concrete questions an operator needs answered during an outage:

- **Structured logs:** Emit single-line JSON logs carrying `timestamp` (ISO-8601 UTC), `level`, `service`, `operation`, `request_id`/`trace_id`, `duration_ms`, and `outcome`. Never log secrets, auth headers, session tokens, or unredacted PII—mask or omit them at the logger boundary.
- **RED & USE metrics:**
  - **RED** per service/endpoint/worker: **R**ate, **E**rrors, **D**uration (histograms for p50/p95/p99, not averages alone).
  - **USE** per host/pool/queue resource: **U**tilization, **S**aturation (queue depth/wait time), **E**rrors.
  - Keep metric label cardinality strictly bounded (never put raw `user_id`, `request_id`, or unbounded URL paths in metric tags).
- **Distributed tracing:** Propagate W3C `traceparent` / correlation IDs across HTTP headers, queue message attributes, and background jobs so a single failed user action traces end-to-end.

---

## 2. SLOs, Actionable Alerting & Blameless Learning

- **Error budgets & SLOs:** Define quantitative SLIs (availability, latency, freshness) and realistic SLOs. When an error budget is exhausted, prioritize stability, resilience, and bug fixes over feature velocity.
- **Alert on user-visible symptoms:** Page only on actionable user impact (elevated error rate, SLO burn, stalled queue, failing payments)—never noisy internal causes—and link every alert to a concrete runbook.
- **Turn incidents into permanent gates:** Hold blameless post-mortems focused on system weaknesses, turning every root cause into an automated test, lint rule, or `_internal/lessons.md` / `docs/solutions/` note.

---

## 3. Lifecycle Probes, Graceful Shutdown & Reversible Delivery

- **Liveness vs. Readiness:** Separate `/healthz` (process alive, zero external dependency checks so a downstream outage doesn't trigger restart loops) from `/readyz` (ready to accept traffic: critical pools initialized, not shutting down).
- **Graceful shutdown & draining:** On `SIGTERM`/`SIGINT`: immediately mark readiness false, stop accepting new connections/jobs, drain in-flight requests within a bounded deadline, flush logs/metrics, close DB pools cleanly, remove lock/temp files, and exit cleanly.
- **Feature flags & safe rollouts:** Gate risky behavioral changes behind explicit flags with safe defaults and a cleanup date (never accumulate permanent dead flags). Prefer small, reversible rollouts (canary, blue/green, or atomic swap) and verify rollback paths before cutover.
