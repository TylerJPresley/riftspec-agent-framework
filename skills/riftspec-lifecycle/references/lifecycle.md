# Lifecycle: Triage & Five-Stage Development Router

Intent: route every task to the lightest lane matching its risk and scope, and link the five evidence-gated stages of Planned Work.
Applies: every task, bug fix, feature, refactor, or release in any project.

## 1. Four-Lane Triage Ladder

Pick the lightest lane whose ceiling fits the task. Never downgrade on a guess, and **never bleed build mechanics (`Stages 2–4` & `gate.mjs`) into Stage 1 Blueprint Authoring (`AUTHOR`)**: blueprint work stays strictly in Stage 1 (`riftspec-blueprints-lint.mjs`); `gate.mjs` is strictly a code repo's test/lint runner, never a domain policy check.

- **`Spike` (`spike/<slug>`):** Throwaway exploration when not enough is known to pin a spec or plan. Work on `spike/<slug>` or in `_internal/scratch/` with zero blueprint/plan ceremony (`push.mjs` mechanically blocks `spike/*` with `[spike]`). Crystallize proven findings via `riftspec-architect` into the blueprint, discard the spike branch, and build cleanly on `feature/<slug>`.
- **`Small Work`:** `<= 2` code/test files (e.g., 1-file fix + regression test) **or** pure doc/prose alignment (`README.md`, `CHANGELOG.md`, `docs/`, `steering/`, `skills/`), changing `0` existing tests and `0` rules, limits, blueprints (`rsb-*.md`), permissions, public APIs/CLI flags, `gate.mjs`, `package.json`, or schemas. Execute directly, run the covering check *after the last edit* (`steering-lint.mjs`, `node gate.mjs`, or targeted test), update `CHANGELOG.md` if user-visible and `_internal/backlog.md` if matching, commit on the base/integration branch per `CONTRIBUTING.md`, and stop.
- **`Quick Change`:** Bounded `3–6` code/test files (or modifying `<= 2` existing test assertions for an explicit bugfix/refactor) with **zero** new architecture, blueprint, rule, limit, permission, public-API, dependency, or schema changes. Runs a 3-step lightweight loop: (1) agree a 5-line inline scope + exact files list with the Owner (no Systems-Thinking Map, no `.criteria`, no mandatory worktree, no Documenter hop unless user-visible); (2) build vertical `RED → GREEN` and run fresh `node gate.mjs` + `test-diff.mjs`; (3) dispatch fresh-context `riftspec-reviewer` with only the 5-line scope and `git diff` to verify spec match and zero weakened tests before commit/PR (or note `UNVERIFIED` on single-agent harnesses).
- **`Planned Work`:** `> 6` files, `> 2` modified existing test assertions, or any new architecture, blueprint, rule, limit, permission, public-API, dependency, or data-model change. Organized into standalone Features carried by `_internal/plans/<slug>.md` + `<slug>.criteria` through the 5 stages below.
- **Emergency Hotfix / Production Rollback (Service-Down Fast-Track):** When production or `main` is actively broken, **restore service first** via a clean `git revert <bad-sha>` (preferred) or the smallest targeted fix approved by the Owner + fresh `node gate.mjs` — never let full planning ceremony prolong an outage. Immediately afterward, log a follow-up item in `_internal/backlog.md` to lock a permanent regression test, sync blueprints if contracts shifted, and record the root cause in `_internal/lessons.md` or `docs/solutions/`.

**Escalation rule:** Crossing a lane ceiling stops work and escalates to the next lane before further edits.

## 2. Backlog Triage (`_internal/backlog.md`)

Keep the four work/queue homes distinct:
- `questions.md` (beside blueprint, when blueprints exist) — spec blanks (`Not supplied:`), layer alignment, and intent questions. Never create `docs/blueprints/questions.md` unasked in repos without blueprints.
- `_internal/backlog.md` — unscheduled work items, bugs, audit follow-ups, and non-blueprint discovery questions (`open`, `promoted:<slug>`, `done`, `dropped`).
- `_internal/proposals/<slug>.md` — detailed design/RFC or framework promotion proposals awaiting Owner sign-off (optionally linked from `backlog.md`).
- `_internal/plans/<slug>.md` — approved Planned Work currently in flight.

When grooming `_internal/backlog.md`: (1) one item per distinct problem titled by the gap (exists vs. intended); (2) one type + one priority label from [`triage-labels.md`](triage-labels.md) (security highest); (3) order by priority then smallest downstream unblocker, pacing chat to one narrow plane at a time; (4) mark items `promoted:<slug>` or `done` (or prune closed duplicates) continuously.

## 3. Five-Stage Pipeline Router (Planned Work)

Load only the stage file needed for the active stage:

| Stage | Owner | Focused Reference | Primary Gate |
|-------|-------|-------------------|--------------|
| **1. Discovery** | `riftspec-architect` (or Director without blueprints) | [`stage-1-discovery.md`](stage-1-discovery.md) | `riftspec-blueprints-lint.mjs` + `--impact`; Owner wording approval |
| **2. Planning** | `riftspec-planner` (+ optional `riftspec-reviewer` red-team) | [`stage-2-planning.md`](stage-2-planning.md) | `verify-plan.mjs --check <slug>.criteria` (+ `<slug>.plan-review.md`) |
| **3. Implementation** | `riftspec-implementer` | [`stage-3-implementation.md`](stage-3-implementation.md) | `worktree.mjs create`, `node gate.mjs`, `verify-plan.mjs --seam <id>` |
| **4. Review** | `riftspec-reviewer`, `riftspec-security-reviewer`, optional `riftspec-compliance-reviewer` | [`stage-4-review.md`](stage-4-review.md) | Blind review → `verify-plan.mjs --require-review` (auto-runs `test-diff.mjs --plan`, checks `Reviewed Commit:` & `.security.md`) |
| **5. Documentation & Close-Out** | `riftspec-documenter` & `riftspec-director` | [`stage-5-closeout.md`](stage-5-closeout.md) | `progress.mjs`, `worktree.mjs clean`, `push.mjs --dry-run`, `lessons.mjs export-solution` |
