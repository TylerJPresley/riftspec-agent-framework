# Core 0 — Engineering Principles & Conflict Precedence

Load this file first before designing, implementing, debugging, optimizing, or auditing software systems. Focuses strictly on language-agnostic engineering invariants—models already know language syntax, and project-specific conventions live in root `AGENTS.md`.

---

## 1. Seven Root Assertions (`E1–E7`)

Every engineering rule in `references/core/` and `references/archetypes/` traces back to one of these seven falsifiable principles:

- **E1. Explicit boundaries and single state ownership.** Keep transport (HTTP/RPC/CLI/queue), domain logic, and storage separated behind narrow interfaces. Every piece of mutable state (in-memory, file, or table) has exactly one authoritative writer, and every third-party SDK sits behind a local adapter.
- **E2. Parse and validate at every trust boundary.** Never trust caller payloads, env vars, files, caches, or third-party responses. Validate once at entry into typed domain values; fail fast on permanent errors (`4xx`) and preserve structured diagnostic context without leaking internals.
- **E3. Security, tenant isolation, and privacy are hard floors.** Least privilege, explicit server-side authZ and tenant-ownership checks (IDOR prevention), parameterized queries, shell-free subprocess arrays, secret isolation, and PII log redaction override speed, brevity, or convenience.
- **E4. Design for failure, concurrency, and safe evolution.** Assume networks stall, clients retry, workers crash mid-job, and two requests hit the same record simultaneously. Require timeouts, jittered retries, idempotent writes, explicit conflict handling (`409`), bounded resources, and backward-compatible expand-and-contract migrations.
- **E5. Reproduce first, test real boundaries, fix whole bug classes.** Never shotgun-patch symptoms. Build a fast deterministic reproduction first, test public behavior on real execution paths (mocking only external third-party boundaries), sweep sibling call paths for the same flaw, and lock every fix with a regression test.
- **E6. Measure before optimizing, keep only proven wins.** Prevent obvious footguns by construction (unbounded buffers, N+1 queries, missing timeouts), but optimize hot paths, prompts, or thresholds only via a frozen baseline metric—reverting any change that fails to move the number.
- **E7. Observable in production, verified by deterministic scripts and cold eyes.** Ship structured logs with correlation IDs, graceful shutdown, and actionable health probes. Verify with deterministic gates (`gate.mjs`, `verify-plan.mjs`, `test-diff.mjs`, `audit.mjs`) and fresh-context adversarial review (`riftspec-reviewer` / `riftspec-security-reviewer`).

---

## 2. Five-Tier Conflict Precedence Ladder

When two guidelines disagree, apply the higher tier without compromise:

1. **Security, Data Integrity & Compliance Hard Floors** — AuthZ/tenant isolation, injection/SSRF/secret hygiene, ACID/data-loss prevention, governing policies.
2. **Active Blueprint & Pinned Plan Decisions** — Explicit Owner requirements, pinned plan trade-offs, and Hyrum's Law public contracts.
3. **System Archetype Constraints** — Service, worker/pipeline, library/SDK, cloud/ops, or AI-backend operational requirements.
4. **Repository Stack & Runtime Conventions** — Local `AGENTS.md` conventions, language idioms, and established module patterns.
5. **Core Engineering Preferences** — Structural defaults whenever tiers 1–4 are silent.

---

## 3. Universal Agent Coding Anti-Patterns (Reject on Sight)

- **Happy-path tunnel vision:** Writing code that passes one mocked unit test while ignoring timeouts, duplicate deliveries, partial failures, empty inputs, or permission checks.
- **Silent error swallowing:** Catching broad exceptions (`catch (e) {}` / `except Exception: pass`) or returning fake defaults (`null`/`[]`/`200 OK`) when an invariant or downstream dependency failed.
- **Mock-everything tautologies:** Mocking the very module or database query under test so the test only verifies the mock's own return value instead of real behavior.
- **God files & leaky layers:** Mixing HTTP request parsing, SQL queries, business rules, and third-party SDK calls in one function or mutating shared tables from multiple unrelated modules.
- **Speculative abstraction (`YAGNI`):** Introducing microservices, generic plugin frameworks, or unused feature flags before a concrete requirement demands them.
- **Shotgun debugging:** Editing code blindly before reproducing the defect and observing actual runtime inputs/state.
