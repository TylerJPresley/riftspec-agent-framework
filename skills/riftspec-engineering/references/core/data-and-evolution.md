# Core 3 — Data Modeling, Storage & Safe Schema Evolution

Implements **E1** and **E4** for persistent data.

---

## 1. Model Before Choosing Storage

- **Invariants first:** Model entities, cardinalities, lifecycles, uniqueness rules, and access patterns before picking a database or schema library. Give every fact one canonical representation (avoid duplicating mutable truth across multiple tables or caches without a defined sync mechanism).
- **Right store for the job:**
  - ACID relational databases (e.g., PostgreSQL, SQLite for single-node local tools) for core transactional state and relational invariants.
  - In-memory stores (e.g., Valkey/Redis) strictly for ephemeral caching, rate-limit counters, or short-lived coordination locks—never as the sole durable source of truth for financial or user-owned records.
  - Object storage (S3-compatible) for blobs/uploads/exports, storing only metadata and object keys in the relational DB.
- **Database-enforced invariants:** Enforce `NOT NULL`, `UNIQUE`, `FOREIGN KEY`, `CHECK`, and composite tenant constraints in the database itself—not solely in application code where concurrent requests or scripts can bypass them.

---

## 2. Safe Querying, Transactions & Auditability

- **Parameterized queries only:** Use bound parameters or parameterized ORM/query builders for 100% of queries—never interpolate untrusted variables into SQL, Cypher, LDAP, or filter strings.
- **Keep transactions short & local:** Never hold an open database transaction across outbound HTTP calls, email sends, LLM requests, or file uploads. Use the transactional outbox pattern (see [../archetypes/workers-and-pipelines.md](../archetypes/workers-and-pipelines.md)) when DB writes must trigger async side effects.
- **Connection pooling & query budgets:** Configure bounded connection pools, statement timeouts, and explicit pagination limits (`LIMIT`) on every list query so unbounded table scans cannot exhaust memory or connections.
- **Audit columns, timestamps & deletion:** Store timestamps in UTC (`timestamptz` / ISO-8601 UTC). Track `created_at`, `updated_at`, and actor identity on core records. Use explicit soft-delete/archival where audit trails or undo matter—and document hard-delete / retention-purge flows cleanly for privacy/GDPR erasure.

---

## 3. Zero-Downtime Schema Evolution (Expand & Contract)

Never run a destructive single-step migration (`DROP COLUMN`, `RENAME COLUMN`, `ALTER TYPE` with table rewrite, `NOT NULL` without default) while old application instances are still serving traffic. Follow **Expand → Backfill → Switch → Contract**:

1. **Expand (additive, backward-compatible):** Add the new nullable column/table/index (`CREATE INDEX CONCURRENTLY` on Postgres so writes aren't locked).
2. **Dual-write & Backfill:** Deploy code that writes both old and new representations (reading with safe fallback), then backfill historical rows in throttled, resumable batches (never one giant lock-holding `UPDATE`).
3. **Verify & Switch reads:** Confirm zero drift/nulls, add `NOT VALID` constraint + `VALIDATE CONSTRAINT`, and switch reads to the new representation.
4. **Contract (separate later deploy):** Once all old code versions are drained, remove legacy dual-writes and drop the deprecated column/table.

Every schema change must live in versioned, automated migration files with explicit rollback/forward-recovery notes—never manual ad-hoc `ALTER TABLE` commands in production.
