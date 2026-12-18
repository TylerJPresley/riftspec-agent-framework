# Stage 2: Planning (`riftspec-planner`)

Intent: turn approved discovery intent into a self-contained feature plan (`_internal/plans/<slug>.md`) and runnable acceptance criteria (`_internal/plans/<slug>.criteria`) with zero unpinned decisions before coding begins.
Applies: every Planned Work feature, and whenever `riftspec-implementer` hits the Two-Strike Rule and requires a revised approach.

## 1. Pre-Design Checks, Prior Solutions & Gap Bounce-Back

Before writing `_internal/plans/<slug>.md`:
1. **Scan Institutional Solutions & Research Cache:** If the repository contains a git-tracked `docs/solutions/` directory, scan its notes for relevant prior fixes, traps, and invariants before designing so solved bugs stay solved. Also check `_internal/research/index.md` to reuse verified findings.
2. **Load Governing Policies:** If `AGENTS.md` declares `## Governing Policies`, read every applicable RFC, policy doc, org skill chapter, or policy pointer up front and pin their binding clauses in Section 3 of the plan.
3. **Load Domain Craft Checklists:** Read [`../../riftspec-engineering/SKILL.md`](../../riftspec-engineering/SKILL.md) and the matching Core/Archetype references (pair with `../../riftspec-interfaces/SKILL.md` for human-facing Web/Mobile/Desktop/CLI work).
4. **Gap Bounce-Back:** If Planning uncovers an unpinned blueprint blank, missing requirement, or contradiction, stop and bounce back to `riftspec-architect` (or `riftspec-director` in non-blueprint repos) to settle it with the Owner before writing `.criteria`.

---

## 2. Systems-Thinking Map

For new subsystems, multi-file refactors, security boundaries, or data-model changes, map the blast radius in ~10 lines citing `file:line` evidence:
- **Purpose & Measure:** What changes and how success is measured.
- **Boundary & Connections:** Callers, consumers, tests, docs, configs, and permissions holding the same fact (enumerated via grep/import graph).
- **Loops, Delays & Second-Order Effects:** Gates, caches, session resumes, and who relies on current behavior (Hyrum's Law).
- **Predicted Touches:** Exact files expected to change (compared against `git diff --name-only` at Stage 4 review).

---

## 3. Plan Structure (`_internal/plans/<slug>.md`)

Use [`../assets/plan-template.md`](../assets/plan-template.md) (modeled on [`../assets/plan-example.md`](../assets/plan-example.md)). Include zero scope inflation (`YAGNI`)—only seams and criteria traced to the Owner's request and cited blueprint IDs.

Declare three required metadata header lines at the top of the plan so git branch, write scope, and changelog stay mechanically synced (`verify-plan.mjs` verifies the active branch matches `Branch:` and changed files stay within `Scope:` / seam `Files:`):
- `Branch: feature/<slug>`
- `Scope: <narrow comma-separated paths or globs>` (plus exact `Files:` per seam)
- `Changelog: <one-line entry for CHANGELOG.md, or "none — <reason>">`

Every plan must contain these six sections:
1. **Blueprint Reference & Outcome:** Link the approved blueprint section/IDs (or discovery summary), state the one-sentence outcome, and list explicit Goal and Non-goals.
2. **Systems-Thinking Map & Predicted Touches:** Purpose & Measure, Boundary & Connections (`file:line`), Loops/Delays/Hyrum's Law, Predicted Touches (`file:line`), and Risks & Unverified items.
3. **Applicable Principles:** List the Owner's principles from `AGENTS.md` (plus any binding clauses from `## Governing Policies`) and which part of the design satisfies each.
4. **Pinned Decisions, Rejected Alternatives & Edge Cases:** One line per decision with its reason, explicit **Rejected Alternatives** (so fresh implementers never re-invent discarded designs), pinned edge cases, and an optional **Surprises & Discoveries** section for failed paths or quirks logged mid-build. **The Implementer decides nothing; an unpinned decision is a planning defect.**
5. **Seams (`[ ] S1`, `[ ] S2`... checkboxes):** Vertical tracer bullets where each step writes the failing test first and minimal code second, leaving the project building and passing tests. Each step lists exact target `Files:`, dependencies, and a brief (≤10 lines).
6. **Existing tests changed (`## 6. Existing tests changed`):** Name every existing test file/case this feature modifies and why, tied to the blueprint change (reconciled mechanically by `test-diff.mjs --plan`).

---

## 4. Runnable Acceptance Criteria (`_internal/plans/<slug>.criteria`) & Quality Floor

- **Format:** One `name :: command` per line, where each command exits `0` on pass. Prefix seam-specific criterion names with their seam ID (`S1-...`, `S2-...`) so per-seam `verify-plan.mjs --seam <id>` runs cleanly.
- **Specification Style:** Write behavior scenarios in **Given/When/Then** and standing rules in **EARS** (`WHEN <trigger>, THE SYSTEM SHALL <result>`; see [`../assets/ears-gwt.md`](../assets/ears-gwt.md)).
- **Required Criteria:** Typecheck, lint, affected unit/integration tests, one check per pinned edge case, a regression test that fails before the fix, and `node gate.mjs` (when present). If the project has tests but no `gate.mjs`, include creating `gate.mjs` in the plan.
- **Constraint-Driven Quality Floor:** Treat current coverage, type, lint, and performance metrics as a ratchet floor. New suppressions, skipped/deleted tests, or weakened assertions fail the gate.
- **Mechanical Plan Validation:** Run syntax and strength checks before build:
  ```bash
  node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs --check _internal/plans/<slug>.criteria
  ```
  Resolve any missing/placeholder `Branch:`/`Scope:` warning or advisory `WARN criteria-strength` (emitted when every criterion is a static existence/grep check with no behavioral execution or test command).

---

## 5. Pre-Build Adversarial Plan Red-Team (`riftspec-reviewer`)

Before `riftspec-implementer` starts coding a multi-seam, architectural, or security-sensitive plan, dispatch `riftspec-reviewer` in fresh context to red-team `_internal/plans/<slug>.md` and `<slug>.criteria` against four failure modes:
1. **Unpinned Decisions:** Any ambiguity or edge case where the Implementer would have to guess.
2. **Fakeable or Incomplete `.criteria`:** Acceptance commands that pass trivially without exercising real behavior or omit negative/error cases.
3. **Missing Blast-Radius Touches:** Callers, configs, permissions, or existing test files missing from Predicted Touches or `## 6. Existing tests changed`.
4. **Scope Inflation (`YAGNI`):** Any step or abstraction not required by the Owner's request and cited blueprint IDs.

`riftspec-reviewer` writes its pre-build verdict to `_internal/plans/<slug>.plan-review.md` (`PASS` or `FAIL` on line 1) so it never collides with Stage 4's `_internal/plans/<slug>.review.md` or `.review.rounds.json`.

**Next Stage:** Once the Owner approves the plan (and `.plan-review.md` is `PASS` when run), proceed to [`stage-3-implementation.md`](stage-3-implementation.md) (or return to [`lifecycle.md`](lifecycle.md)).
