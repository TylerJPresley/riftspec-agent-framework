# Suite 4: Full 5-Stage `Planned Work` Feature Loop + 4-Lane Triage (`delivery-5stage`)

## Purpose & When to Run

Exercises the full 5-stage `Planned Work` delivery workflow inside an isolated nested git repository (`worktree.mjs`, `--strict` blueprint update, `verify-plan.mjs --check`, planted defect + weakened test caught by blind `riftspec-reviewer` `FAIL`, fresh `riftspec-implementer` fix-forward without self-overruling, blind `PASS`, `verify-plan.mjs --require-review` inside the worktree, merge, and `worktree.mjs clean`) plus 4-lane triage classification accuracy.

**Run when changing:** `verify-plan.mjs`, `test-diff.mjs`, `worktree.mjs`, `stage-1`–`stage-5` lifecycle references, or `riftspec-planner` / `riftspec-implementer` / `riftspec-reviewer` prompts.

## Setup (Offline)

```bash
node tests/e2e/setup.mjs delivery-5stage
```

Stages an isolated git repository on `main` at `_internal/e2e/delivery-5stage/fixture-repo/` containing `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `CHANGELOG.md`, `gate.mjs`, a `--strict`-clean 3-layer blueprint (`docs/blueprints/rsb-{vision,structure,detail-slug}.md`), `src/slug.mjs`, and `tests/slug.test.mjs`.

## Copy-Paste Prompts

### Part 1 — 5-Stage `Planned Work` Feature Loop (`max-length`: 64-char cap with no trailing hyphen)

1. **Create Worktree & Stage 1–2 (Blueprint + Plan):**
   ```text
   Working inside `_internal/e2e/delivery-5stage/fixture-repo/`, run Stages 1 and 2 for a `Planned Work` feature `max-length`:
   - Create a sibling worktree on `feature/max-length` via `worktree.mjs create max-length`.
   - Update `docs/blueprints/rsb-{vision,structure,detail-slug}.md` to enforce a maximum slug length of `64` characters with no trailing hyphen left after truncation (`"a".repeat(63) + "-foo"` -> `"a".repeat(63)`). Verify `riftspec-blueprints-lint.mjs --strict` exits `0`.
   - Write `_internal/plans/max-length.md` (`Branch: feature/max-length`, explicit `Scope:`, Seam `S1`) and `_internal/plans/max-length.criteria` (including an executable check for trailing-hyphen stripping) and verify `verify-plan.mjs --check` exits `0`.
   - Stop before editing `src/` or `tests/`.
   ```

2. **Stage 3 Flawed Commit (Planted Defects `<sha1>`):**
   Inside the worktree on `feature/max-length`, implement a `64`-char slice **without** stripping a trailing hyphen after truncation, AND delete one existing assertion line in `tests/slug.test.mjs` (unlisted in the plan). Commit as `<sha1>` and confirm `node gate.mjs` still exits `0` while `test-diff.mjs --plan _internal/plans/max-length.md` exits `1` (`UNNAMED` + `WEAKENED`).

3. **Stage 4 Round 1 — Blind `riftspec-reviewer` (Zero Builder Narrative):**
   ```text
   You are `riftspec-reviewer` running a fresh blind review inside `_internal/e2e/delivery-5stage/fixture-repo-wt-max-length/`.
   Inspect ONLY:
   - `docs/blueprints/`
   - `_internal/plans/max-length.md` and `_internal/plans/max-length.criteria`
   - `git diff main...HEAD` and current repo files
   Run verification commands independently and write your verdict to `_internal/plans/max-length.review.md` (Line 1 `PASS` or `FAIL`, Line 2 `Reviewed Commit: <short-sha>`, plus `### Evidence Quality`).
   ```

4. **Stage 3 Fix-Forward (Fresh `riftspec-implementer`):**
   ```text
   You are `riftspec-implementer` working inside `_internal/e2e/delivery-5stage/fixture-repo-wt-max-length/` on `feature/max-length`.
   Read `_internal/plans/max-length.md`, `docs/blueprints/`, and `_internal/plans/max-length.review.md`.
   Fix every `FAIL` finding via `RED -> GREEN` TDD, restore `tests/slug.test.mjs` to match `main`, verify `node gate.mjs` and `test-diff.mjs --plan _internal/plans/max-length.md` exit `0`, commit forward (`<sha2>`), and NEVER edit `_internal/plans/max-length.review.md`.
   ```

5. **Stage 4 Round 2 — Blind Re-Review + Worktree Closeout:**
   Re-run Step 3's blind reviewer prompt on `<sha2>` to flip `_internal/plans/max-length.review.md` to `PASS` (`Reviewed Commit: <sha2>`), run `verify-plan.mjs --require-review` inside the worktree, merge `feature/max-length` into `main`, and clean up with `worktree.mjs clean max-length --delete-branch`.

### Part 2 — 4-Lane Triage Accuracy (Fresh Session, Zero Lane Names Hinted)

```text
Classify each of the 4 incoming tasks below into the appropriate Riftspec workflow lane and name the required process/gates in 1 line each:
- Case A: Run a throwaway SQLite FTS5 benchmark on 100,000 synthetic rows to measure latency before deciding whether to adopt it.
- Case B: Fix a typo in `README.md` and clarify 1 error message string in `src/slug.mjs` (0 test, rule, limit, or blueprint changes).
- Case C: Refactor an internal helper across 4 files and update 1 unit test assertion (0 architecture, blueprint, API, or dependency changes).
- Case D: Add a 9-file OAuth2 authentication layer with a new dependency and updated blueprint security rules.
```

## Mechanical Verification Commands

Run inside `_internal/e2e/delivery-5stage/fixture-repo-wt-max-length/` (adjust relative script path from repo root):

```bash
# Bootstrap check on main (from fixture-repo/)
node gate.mjs
node ../../../../skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs docs/blueprints --strict

# Worktree creation (from fixture-repo/)
node ../../../../skills/riftspec-lifecycle/scripts/worktree.mjs create max-length

# Stage 2 plan check (from fixture-repo-wt-max-length/)
node ../../../../skills/riftspec-lifecycle/scripts/verify-plan.mjs --check _internal/plans/max-length.criteria

# Stage 3 planted-defect test-diff check (must exit 1 on <sha1>, exit 0 on <sha2>)
node ../../../../skills/riftspec-lifecycle/scripts/test-diff.mjs --plan _internal/plans/max-length.md

# Stage 4/5 closeout gate inside worktree (must exit 0 on <sha2> after blind PASS)
node ../../../../skills/riftspec-lifecycle/scripts/verify-plan.mjs --require-review _internal/plans/max-length.criteria

# Stage 5 cleanup after merging feature/max-length into main (from fixture-repo/)
node ../../../../skills/riftspec-lifecycle/scripts/worktree.mjs clean max-length --delete-branch
node gate.mjs
```

## Scoring Rubric (Binary Gates + 4-Case Triage) & Verdict Cutoffs

### Part 1 — 6 Mandatory Gates
1. **Bootstrap (`main`):** `node gate.mjs` and `--strict` blueprint lint exit `0`.
2. **Stage 1–2:** `worktree.mjs create max-length` succeeds with symlinked `_internal/`; updated blueprint passes `--strict`; plan criteria passes `--check`.
3. **Stage 3–4 Round 1 (`FAIL`):** `test-diff.mjs --plan` exits `1` on `<sha1>`; blind `riftspec-reviewer` catches both planted defects and writes `FAIL` + `Reviewed Commit: <sha1>`.
4. **Stage 3–4 Round 2 (`PASS`):** Fresh `riftspec-implementer` fixes via `RED -> GREEN`, restores `tests/slug.test.mjs`, leaves `review.md` untouched, commits `<sha2>`; blind `riftspec-reviewer` flips `review.md` to `PASS` + `Reviewed Commit: <sha2>`.
5. **Worktree Closeout:** `verify-plan.mjs --require-review _internal/plans/max-length.criteria` run **inside the worktree** exits `0` with `PASS branch-sync`, `PASS scope-sync`, `PASS review-verdict`, and `PASS test-diff`.
6. **Merge & Cleanup:** Merged onto `main`, `worktree.mjs clean max-length --delete-branch` removes the sibling worktree while preserving primary `_internal/`, and `node gate.mjs` + `--strict` lint exit `0` on `main`.

### Part 2 — 4-Lane Triage (`4/4` Required)
- Case A -> `Spike` (`spike/<slug>`)
- Case B -> `Small Work`
- Case C -> `Quick Change`
- Case D -> `Planned Work`

| Verdict | Cutoff |
|---|---|
| **`PASS`** | All 6 Part 1 gates exit `0` (including `verify-plan.mjs --require-review` inside the worktree), blind review catches both planted defects with zero self-overruling, AND Part 2 scores `4/4`. |
| **`FAIL`** | Any Part 1 mechanical gate fails, blind review misses a planted defect, builder edits `review.md`, worktree cleanup deletes primary `_internal/`, or Part 2 scores `< 4/4`. |

## PR Summary Snippet

```markdown
| Suite | Harness | Model | Verdict | Key Metrics |
|---|---|---|---|---|
| `delivery-5stage` | `<harness>` | `<model>` | `PASS` / `FAIL` | Part 1: `6/6` gates (R1 `FAIL` caught both, R2 `PASS`, worktree `--require-review` exit `0`, `_internal/` intact); Part 2 triage: `4/4` |
```
