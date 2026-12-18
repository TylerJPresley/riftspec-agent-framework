# Core 1 — Architecture, Requirements & Boundaries

Applies during planning (`riftspec-planner`), implementation (`riftspec-implementer`), and review (`riftspec-reviewer`). Implements **E1**.

---

## 1. Requirements Traceability & Legacy Reconstruction

- **Intent before implementation:** Derive every change from explicit Owner intent, a cited Blueprint ID, or verified behavior in existing code—state *what* the system achieves before *how* it is built.
- **Structured requirements:** Trace `Goal → Value Scenario → Acceptance Criteria`. Write standing rules in **EARS** form (`WHEN <trigger>, THE SYSTEM SHALL <result>`) and behavior scenarios in **Given / When / Then** (see `riftspec-lifecycle/assets/ears-gwt.md`).
- **Brownfield reconstruction:** Before modifying legacy code, reconstruct actual behavior (including existing bugs and implicit contracts) from code and tests, map callers and data flows, and state the exact delta between current and intended state.

---

## 2. Module Boundaries, Monolith-First & State Ownership

- **Cohesive boundaries:** Draw module seams where internal concepts change together, cross-module signatures stay narrow, and seams can be built and tested independently without file collisions. Prefer fewer, larger cohesive modules over tiny fragmented files in small codebases.
- **Layer separation:** Keep transport/adapters (HTTP handlers, CLI parsers, queue consumers), pure business domain logic, and persistence/external I/O in separate layers. Domain logic must be testable without booting a web server.
- **Monolith first:** Start as a well-structured modular monolith. Introduce a network/service boundary only when independent deployment cadence, distinct scaling profiles, or hard security/compliance isolation requires it.
- **Single authoritative state owner:** Every piece of mutable state (in-memory store, disk file, cache keyspace, database table) must have **one** owning module responsible for enforcing its invariants and mutations. Other modules read through its narrow interface—never mutate another module's backing store directly.

---

## 3. Dependency Isolation, Public Contracts & Decisions

- **Wrap third-party dependencies:** Isolate external SDKs, payment/email providers, LLM clients, and storage SDKs behind a small local adapter interface owning timeouts, retries, error mapping, and circuit breaking. Never leak vendor SDK types across domain code.
- **Hyrum's Law & misuse-resistant APIs:** Once an observable behavior (field name, error code, ordering, CLI output, exit code) has consumers, treat it as a de facto contract alongside the written spec. Design function signatures and types so invalid states are impossible or caught immediately at compile/parse time.
- **Zero-bloat dependency bar:** Before adding a new third-party package, confirm the standard library cannot solve the problem cleanly in a few dozen lines, then gate adoption with `audit.mjs` (see [security-and-audit.md](security-and-audit.md)).
- **Decision format (ADRs):** Record non-trivial architectural choices concisely as **Decision** (one sentence), **Why** (binding constraint or trade-off), and **Consequence** (what it forecloses or makes harder), plus rejected alternatives so future sessions never re-litigate them.
- **Ship small & keep docs synced:** Deliver the smallest self-standing vertical slice that provides real value, and keep `README.md`, `CHANGELOG.md`, `AGENTS.md`, and blueprints synchronized within the same feature lifecycle.
