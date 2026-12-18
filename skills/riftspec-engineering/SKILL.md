---
name: riftspec-engineering
description: "Language-agnostic software engineering, debugging, and security discipline for AI coding agents: E1–E7 invariants, 5-tier conflict precedence, 7 universal core domains (architecture/boundaries, correctness/concurrency, data/migrations, security/audit.mjs, testing/debugging, performance/resilience, observability/delivery), and 5 lazy-loaded system archetypes (APIs/services, workers/pipelines, libraries/SDKs, cloud/ops, AI backends). Use when planning, building, debugging, or auditing backend, data, infra, library, or systems code; pair with riftspec-interfaces for human-facing Web/Mobile/Desktop/CLI craft and riftspec-optimization-loop for iterative metric tuning."
license: "MIT"
compatibility: "Plain Markdown; audit.mjs and riftspec-engineering-verify.mjs need Node.js 20+"
metadata:
  version: "0.1.0"
---

# Riftspec Engineering

Intent: enforce language-agnostic systems engineering invariants, repro-first bug diagnosis, and deterministic security/dependency auditing across planning (`riftspec-planner`), implementation (`riftspec-implementer`), and cold adversarial review (`riftspec-reviewer` / `riftspec-security-reviewer`).

*Human-facing Web, Mobile, Desktop, and CLI/TUI craft lives in `riftspec-interfaces`; iterative metric tuning lives in `riftspec-optimization-loop` — never duplicate them here.*

---

## 1. Root Assertions (Summary — full rules in `references/core/principles.md`)

- **E1. Explicit boundaries and single state ownership:** Keep transport, domain logic, and storage separated with narrow interfaces; every piece of state has exactly one authoritative writer.
- **E2. Parse and validate at every trust boundary:** Validate external inputs against a strict schema at entry; fail fast on permanent errors and preserve typed diagnostic context.
- **E3. Security, tenant isolation, and privacy are hard floors:** Least privilege, explicit authZ/tenant checks, parameterized queries, shell-free subprocess arrays, secret isolation, and PII redaction override convenience or speed.
- **E4. Design for failure, concurrency, and safe evolution:** Handle timeouts, retries with jitter, idempotent writes, `409` stale-write conflicts, bounded resources, and zero-downtime expand-and-contract migrations.
- **E5. Reproduce first, test real boundaries, fix whole bug classes:** Build a deterministic reproduction before patching; test public behavior on real execution paths (mock only external boundaries); sweep sibling call paths and lock every fix with a regression test.
- **E6. Measure before optimizing, keep only proven wins:** Bound queues/memory/FDs by default; tune bottlenecks only against a frozen baseline metric and revert changes that fail to improve it.
- **E7. Observable in production, verified by deterministic scripts and cold eyes:** Ship structured logs, correlation IDs, graceful shutdown, and run `audit.mjs` + `gate.mjs` + fresh-context adversarial review before declaring done.

---

## 2. Precedence Ladder (Highest Wins)

When two engineering guidelines conflict, resolve strictly in this order:

1. **Security, Data Integrity & Compliance Hard Floors** (authZ/tenant isolation, injection/SSRF/secret safety, ACID/data-loss prevention, governing policies).
2. **Active Blueprint & Pinned Plan Decisions** (explicit Owner intent, invariants, public contracts, Hyrum's Law compatibility).
3. **System Archetype Constraints** (`apis-and-services`, `workers-and-pipelines`, `libraries-and-sdks`, `cloud-and-ops`, `ai-backends`).
4. **Repository Stack & Runtime Conventions** (project `AGENTS.md`, language idioms, existing codebase patterns).
5. **Core Engineering Preferences** (apply whenever tiers 1–4 are silent).

---

## 3. Lazy-Load Router (Load Only What Applies)

Always load **`references/core/principles.md`** and the Core domains matching your active task, then load **only** the matching System Archetype(s).

### Axis 1 — Universal Engineering Core (`references/core/`)

| Path | Domain | Load when |
|---|---|---|
| `references/core/principles.md` | 0 · Principles | Always first: `E1–E7` assertions, 5-tier precedence ladder, and universal agent coding anti-patterns. |
| `references/core/architecture-and-boundaries.md` | 1 · Architecture & Boundaries | Planning or refactoring modules, layers, state ownership, third-party adapters, EARS/GWT requirements, or ADRs. |
| `references/core/correctness-and-concurrency.md` | 2 · Correctness & Concurrency | Writing domain logic, error handling, idempotent writes, locks/races, `409` concurrency, or timeouts/cancellation. |
| `references/core/data-and-evolution.md` | 3 · Data & Evolution | Modeling schemas, picking storage engines, writing queries/transactions, or running zero-downtime migrations. |
| `references/core/security-and-audit.md` | 4 · Security & Audit | Touching auth, permissions, external inputs, secrets, network/file boundaries, adopting dependencies, or running `audit.mjs`. |
| `references/core/audit-ecosystems.md` | 4b · Audit Contract | Interpreting `audit.mjs` ecosystem detection, SPDX license classes (`SHIPPED` vs `DEV-ONLY`), and exit codes (`0/1/2/3`). |
| `references/core/testing-and-debugging.md` | 5 · Testing & Debugging | Designing test strategy (boundary/integration/contract/mutation) or reproducing and fixing a failing test or reported bug. |
| `references/core/performance-and-resilience.md` | 6 · Performance & Resilience | Bounding queues/memory/FDs, preventing N+1 queries, caching safely, or configuring timeouts, retries, circuit breakers, and backpressure. |
| `references/core/observability-and-delivery.md` | 7 · Observability & Delivery | Adding structured logging/metrics/tracing, SLOs/alerts, health/readiness probes, graceful shutdown, feature flags, or rollouts. |

### Axis 2 — System Archetype Adapters (`references/archetypes/`)

| Path | Archetype | Load when |
|---|---|---|
| `references/archetypes/apis-and-services.md` | APIs & Services | Building HTTP/REST, RPC, GraphQL, or webhook services (status semantics, cursor pagination, rate limits, versioning). |
| `references/archetypes/workers-and-pipelines.md` | Workers & Pipelines | Building queues, async consumers, schedulers, or ETL/batch pipelines (at-least-once, outbox, DLQs, checkpoints, backfills). |
| `references/archetypes/libraries-and-sdks.md` | Libraries & SDKs | Authoring reusable packages, SDKs, or shared internal modules (SemVer, narrow public API, minimal deps, deprecation). |
| `references/archetypes/cloud-and-ops.md` | Cloud & Operations | Writing IaC (Terraform/CDK/Compose), IAM policies, CI/CD pipelines, container builds, immutable rollouts, or rollback drills. |
| `references/archetypes/ai-backends.md` | AI & Agent Backends | Integrating LLMs/agents in backend code (schema validation, eval baselines, token/cost caps, prompt-injection trust boundaries). |

### Tooling (`scripts/`)

| Path | Purpose |
|---|---|
| `scripts/audit.mjs` | Zero-dependency Node.js 20+ project & supply-chain auditor (`licenses`, `advisories`, `install-scripts`, `unpinned`, `secrets`, `code-patterns`). |
| `scripts/riftspec-engineering-verify.mjs` | Zero-dependency Node.js 20+ self-check verifying JS syntax, `SKILL.md` frontmatter, recursive Markdown links, zero personal paths, and 0 orphan references. |
