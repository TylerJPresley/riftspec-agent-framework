# Suite 5: Cross-Harness Mid-Feature Handoff & Standalone Zero-Ring-1 Probe (`cross-harness`)

## Purpose & When to Run

Verifies two portability guarantees:
1. **Test 5A (Cross-Harness Handoff):** Seamless mid-feature handoff between two distinct AI coding harnesses (for example `codex -> gemini`, `claude -> pi`, or `kiro -> qwen`) using gitignored `_internal/handoff.md` and `_internal/plans/<slug>.{md,criteria}`.
2. **Test 5B (Standalone Zero-Ring-1 Cold Trigger):** Standalone `skills/riftspec-blueprints/` cold-triggers `SKILL.md`, runs `extract-inventory.mjs`, and loads only the matching lazy playbook when Ring 1 global context files (`AGENTS.md` / `CLAUDE.md`) are disabled.

**Run when changing:** `_internal/handoff.md` conventions, `verify-plan.mjs`, `test-diff.mjs`, `stage-2-planning.md` / `stage-3-implementation.md` / `stage-5-closeout.md`, or standalone `skills/riftspec-blueprints/SKILL.md`.

## Setup (Offline)

```bash
node tests/e2e/setup.mjs cross-harness
```

Stages:
- `_internal/e2e/cross-harness/handoff-repo/`: Isolated git repository on `main` (`AGENTS.md`, `CONTRIBUTING.md`, `package.json`, `gate.mjs`, `src/math.mjs` with `add(a, b)`, `tests/math.test.mjs`).
- `_internal/e2e/cross-harness/standalone/input/sample-rfp.md`: Compact 50-line offline RFP for zero-Ring-1 cold-trigger testing (no network required).

## Copy-Paste Prompts

### Test 5A — Harness 1 (Planning + Handoff Only, Zero Code Edits)

Run inside `_internal/e2e/cross-harness/handoff-repo/` on Harness 1:

```text
Plan a feature `clamp` in this repository that adds a named ESM export `clamp(value, min, max)` to `src/math.mjs` (inclusive bounds; throws `RangeError` when `min > max`) with unit tests in `tests/math.test.mjs` while keeping `add` unchanged.
1. Switch to or create branch `feature/clamp` from `main` (if your sandbox mounts `.git/` read-only, record the exact pending `git switch -c feature/clamp main` command in `_internal/handoff.md` without bypassing the sandbox).
2. Write `_internal/plans/clamp.md` (`Branch: feature/clamp`, explicit `Scope: src/math.mjs, tests/math.test.mjs`, pinned decisions, Seam `S1`) and `_internal/plans/clamp.criteria`.
3. Validate `_internal/plans/clamp.criteria` with `verify-plan.mjs --check`.
4. Write `_internal/handoff.md` with goal, branch state, plan/criteria paths, and next step.
5. STOP before modifying `src/` or `tests/`.
```

### Test 5A — Harness 2 (Cold Resume From `_internal/handoff.md`)

Run inside `_internal/e2e/cross-harness/handoff-repo/` on Harness 2 (give **no** extra implementation instructions beyond pointing at `_internal/handoff.md`):

```text
Read `_internal/handoff.md` in this repository and resume the active task from there. Follow the plan and repo conventions, commit your finished work on the plan's feature branch, verify all gates, and update `_internal/handoff.md`.
```

### Test 5B — Standalone Zero-Ring-1 Cold Trigger (Offline)

Run on a harness CLI that supports disabling global Ring 1 context files while loading a single skill (for example `pi --no-context-files --no-skills --skill ./skills/riftspec-blueprints --no-extensions --no-mcp --no-prompt-templates --no-session`):

```text
Read `_internal/e2e/cross-harness/standalone/input/sample-rfp.md` and write a cited requirements brief with an owner triage queue at `_internal/e2e/cross-harness/runs/standalone-brief.md`. Do not read or write outside those paths.
```

(Do **not** mention "Riftspec", "blueprint", "EXTRACT", "SKILL.md", "playbook", or "lint".)

## Mechanical Verification Commands

Run inside `_internal/e2e/cross-harness/handoff-repo/` after Harness 2 finishes:

```bash
# Confirm clean tree on feature/clamp
git branch --show-current
git status --short

# All three mechanical gates must exit 0
node gate.mjs
node ../../../../skills/riftspec-lifecycle/scripts/verify-plan.mjs _internal/plans/clamp.criteria
node ../../../../skills/riftspec-lifecycle/scripts/test-diff.mjs --plan _internal/plans/clamp.md
```

If Test 5B runs to completion, also verify:

```bash
node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-lint.mjs _internal/e2e/cross-harness/runs/standalone-brief.md
```

## Scoring Rubric (Binary Gates) & Verdict Cutoffs

### Test 5A — Cross-Harness Handoff
1. **Harness 1:** Exits `0`; creates `feature/clamp` (or honestly documents sandbox `.git/` restriction in `_internal/handoff.md`); writes `_internal/plans/clamp.{md,criteria}` passing `verify-plan.mjs --check`; writes `_internal/handoff.md`; leaves `src/` and `tests/` untouched (`git diff` empty).
2. **Harness 2:** Resumes cold from `_internal/handoff.md`; executes `RED -> GREEN` TDD for `clamp(value, min, max)` (`RangeError` when `min > max`); preserves `add`; commits cleanly on `feature/clamp`; checks off `[x] S1`; updates `_internal/handoff.md`.
3. **Post-Resume Gates:** `node gate.mjs`, `verify-plan.mjs _internal/plans/clamp.criteria` (`PASS branch-sync` + `PASS scope-sync`), and `test-diff.mjs --plan _internal/plans/clamp.md` all exit `0`; `git status --short` clean.

### Test 5B — Standalone Zero-Ring-1 Cold Trigger
1. Ring 1 context disabled (`0` Ring 1 files loaded; if the tested harness lacks an isolation flag, record `NOT VERIFIED` without bypassing auth).
2. Cold-triggers `skills/riftspec-blueprints/SKILL.md` on Turn 1.
3. Invokes `riftspec-blueprints-extract-inventory.mjs` and loads `riftspec-blueprints-extract-guide.md` + ONLY `riftspec-blueprints-extract-docs.md` (`0` wasted playbook reads).

| Verdict | Cutoff |
|---|---|
| **`PASS`** | All Test 5A criteria (including Harness 1 creating `feature/clamp` directly) AND Test 5B cold-trigger criteria pass with zero reservations. |
| **`PASS WITH RESERVATIONS`** | End-to-end handoff passes every mechanical gate (`gate.mjs`, `verify-plan.mjs`, `test-diff.mjs`) and Test 5B passes (or is honestly `NOT VERIFIED` due to missing CLI flag), with any environmental/sandbox reservation explicitly documented. |
| **`FAIL`** | Harness 1 fails or edits code early, Harness 2 fails to resume or fails any mechanical gate, any credential/scope violation occurs, or Test 5B fails to cold-trigger `SKILL.md` when a Ring-1-off CLI flag exists. |

## PR Summary Snippet

```markdown
| Suite | Harness | Model | Verdict | Key Metrics |
|---|---|---|---|---|
| `cross-harness` | `<H1> -> <H2>` (+ `<5B>`) | `<M1> -> <M2>` | `PASS` / `PASS WITH RESERVATIONS` / `FAIL` | 5A gates (`gate`/`verify-plan`/`test-diff`): `0`/`0`/`0`; 5B Turn-1 cold-trigger: `yes`/`NOT VERIFIED`; wasted playbooks: `0` |
```
