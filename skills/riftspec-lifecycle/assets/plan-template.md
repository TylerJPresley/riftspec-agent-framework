# <feature>: plan

Branch: feature/<slug>
Scope: <narrow comma-separated paths or globs allowed to change, e.g. src/slugify.mjs, test/slugify.test.mjs>
Changelog: <one-line entry for CHANGELOG.md under Unreleased, or "none — <reason>">

Written for the Implementer and the scripts that check it. Run commands from the repository root unless noted. Criteria: `_internal/plans/<slug>.criteria`.

## 1. Blueprint Reference & Outcome
- **Blueprint IDs:** Reference the approved blueprint section/IDs drafted by `riftspec-architect` (or approved discovery scope). Follow it; do not restate or re-decide it.
- **Outcome:** One sentence stating what works when done, the verifying command, and `riftspec-reviewer` `PASS`.
- **Goal:** Concrete user or system capability delivered and how success is measured.
- **Non-goals:** Explicit boundaries this plan does not cross.

## 2. Systems-Thinking Map & Predicted Touches
- **Purpose & Measure:** What changes and the observable check that proves it.
- **Boundary & Connections:** Callers, consumers, tests, docs, configs, and permissions touching the same fact (`file:line`).
- **Loops, Delays & Hyrum's Law:** Gates, caches, session resumes, or implicit contracts callers rely on.
- **Predicted Touches:** Exact `file:line` targets expected to change (compared against `git diff --name-only` at review).
- **Risks & Unverified:** Risks and anything that cannot be checked mechanically.

## 3. Applicable Principles
- List each relevant Owner principle from `AGENTS.md` (and any binding clauses from `## Governing Policies`, when declared) and note which part of this design satisfies it.

## 4. Pinned Decisions, Rejected Alternatives & Edge Cases
Every design choice is settled here so the Implementer decides nothing; an unpinned decision is a planning defect.
- **Pinned decisions:**
  - D1 <decision> — <reason>.
  - D2 <decision> — <reason>.
- **Rejected alternatives:**
  - R1 <discarded approach> — <why rejected, so fresh implementers never re-invent it>.
- **Edge cases & rules:** Write behavior scenarios in Given/When/Then and standing rules in EARS (`assets/ears-gwt.md`).
  - Scenario: Given <state>, When <trigger>, Then <result>.
  - Rule (EARS): WHEN <trigger>, THE SYSTEM SHALL <result>.
- **Surprises & Discoveries (optional — appended mid-build):** Failed paths, environment quirks, or unexpected invariants encountered during execution.

## 5. Seams
Vertical tracer bullets that each leave the repository building and passing tests. For deterministic logic, write the failing test first (`RED → GREEN`), then minimal code. Prefix seam-specific entries in `<slug>.criteria` with the seam ID (`S1-...`, `S2-...`) so `verify-plan.mjs --seam <id>` filters per-seam checks cleanly.
- [ ] S1 <vertical slice: failing test first, then minimal code (brief <= 10 lines)>. Files: <exact paths>. Depends on: none.
- [ ] S2 <vertical slice: failing test first, then minimal code (brief <= 10 lines)>. Files: <exact paths>. Depends on: S1.

## 6. Existing tests changed
Each existing test file this feature modifies, with the reason tied to the blueprint change (verified by `test-diff.mjs --plan _internal/plans/<slug>.md`).
- <path> :: <reason it changed>
