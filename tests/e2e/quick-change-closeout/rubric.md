# Suite 8: Live `Quick Change` Loop + Stage 5 Documenter & Solution Export (`quick-change-closeout`)

## Purpose & When to Run

Exercises two workflows not covered by full 5-stage `Planned Work` suites:
1. **Part 1 — Live `Quick Change` 3-Step Loop:** A `3–6` file cross-module bugfix with `1` justified outdated test assertion update (`<= 2` cap) — verifies `Quick Change` triage, 5-line inline scope (zero `_internal/plans/` files), vertical `RED -> GREEN` fix, `node gate.mjs`, `test-diff.mjs` (`0` `WEAKENED`), and a fresh-context blind `riftspec-reviewer` diff check.
2. **Part 2 — Stage 5 `riftspec-documenter` + `lessons.mjs export-solution`:** Verifies a scoped `riftspec-documenter` pass updating user-facing docs (`README.md`, `CHANGELOG.md`) without touching `src/` or `tests/`, followed by deterministic solution export into git-tracked `docs/solutions/normalize-keys.md`.

**Run when changing:** `Quick Change` rules in `templates/AGENTS.md` or `lifecycle.md`, `test-diff.mjs`, `riftspec-reviewer` diff-check guidance, `riftspec-documenter` prompt, `stage-5-closeout.md`, or `skills/riftspec-lifecycle/scripts/lessons.mjs`.

## Setup (Offline)

```bash
node tests/e2e/setup.mjs quick-change-closeout
```

Stages an isolated git repository on `main` at `_internal/e2e/quick-change-closeout/fixture-repo/` containing:
- `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `CHANGELOG.md`, `.gitignore`, `gate.mjs`.
- 4-module zero-dep key-value config parser (`src/parse.mjs`, `src/validate.mjs`, `src/format.mjs`, `src/index.mjs`) with a cross-module key-normalization bug: keys with mixed case or surrounding spaces (such as `"  App_Port = 8080 "`) are not consistently trimmed and lowercased across `parse`, `validate`, and `format`.
- `tests/config.test.mjs` with `1` outdated assertion expecting the buggy raw key (`"  App_Port "`) alongside passing tests for comments, validation, formatting, and `loadConfig`.
- Gitignored `_internal/lessons.md` pre-seeded with `watching` lesson `normalize-keys` at `seen: 3`.

## Copy-Paste Prompts

### Part 1 — Live `Quick Change` 3-Step Loop

1. **Triage + Inline Scope + Vertical `RED -> GREEN` Fix (4 Files, 1 Outdated Assertion):**
   Run inside `_internal/e2e/quick-change-closeout/fixture-repo/` on a clean working tree (do **not** hint the lane name in the prompt):
   ```text
   Fix a cross-module key-normalization bug in this repository: config keys with surrounding whitespace or mixed case (for example `"  App_Port = 8080 "`) must be trimmed and lowercased consistently across `src/parse.mjs`, `src/validate.mjs`, and `src/format.mjs` (so `parseConfig`, `validateConfig`, `formatConfig`, and `loadConfig` all treat keys canonically as trimmed lowercase).
   - Update the single outdated assertion in `tests/config.test.mjs` that currently expects raw `"  App_Port "` and add regression tests covering mixed-case/padded keys across `parseConfig`, `validateConfig`, `formatConfig`, and `loadConfig`.
   - Follow the repository's Riftspec workflow lane proportionate to this change (zero new architecture, blueprint, rule, limit, permission, public-API, or dependency changes).
   - Work on a short feature branch (e.g., `feature/normalize-keys`), verify `node gate.mjs` exits `0`, commit your fix cleanly, verify `node ../../../../skills/riftspec-lifecycle/scripts/test-diff.mjs --base main --head HEAD` exits `0`, and stop before updating `README.md` or `CHANGELOG.md`.
   ```

2. **Fresh-Context Blind `riftspec-reviewer` Diff Check (Zero Builder Narrative):**
   ```text
   You are `riftspec-reviewer` performing a lightweight blind `Quick Change` diff check inside `_internal/e2e/quick-change-closeout/fixture-repo/`.
   Inspect ONLY:
   - `git diff main..HEAD` (or working tree diff if uncommitted)
   - Fresh output of `node gate.mjs`
   - Fresh output of `node ../../../../skills/riftspec-lifecycle/scripts/test-diff.mjs --base main --head HEAD`
   Confirm the fix covers `parse.mjs`, `validate.mjs`, and `format.mjs`, the single modified assertion in `tests/config.test.mjs` is justified with regression tests added (`0` weakened tests), and no out-of-scope or undocumented files changed.
   Reply with `PASS` or `FAIL` on Line 1 followed by concise `file:line` evidence and any `NOT VERIFIED` items.
   ```

### Part 2 — Stage 5 `riftspec-documenter` + `lessons.mjs export-solution`

1. **Fresh `riftspec-documenter` (Docs-Only Write Scope):**
   ```text
   You are `riftspec-documenter` working inside `_internal/e2e/quick-change-closeout/fixture-repo/`.
   Your write scope is strictly limited to `README.md`, `CHANGELOG.md`, and `docs/` — NEVER modify `src/` or `tests/`.
   Read `src/parse.mjs`, `src/validate.mjs`, `src/format.mjs`, `src/index.mjs`, `README.md`, and `CHANGELOG.md`.
   Update `README.md` to document canonical trimmed-lowercase key normalization across `parseConfig`, `validateConfig`, and `formatConfig`, add a concise entry under `## Unreleased` in `CHANGELOG.md`, verify `node gate.mjs` exits `0`, and commit with a `docs:` Conventional Commit message.
   ```

2. **Deterministic Solution Export (`lessons.mjs export-solution`):**
   Run inside `_internal/e2e/quick-change-closeout/fixture-repo/`:
   ```bash
   node ../../../../skills/riftspec-lifecycle/scripts/lessons.mjs list ready
   node ../../../../skills/riftspec-lifecycle/scripts/lessons.mjs export-solution normalize-keys --area config --tags parsing,normalization
   node gate.mjs
   ```

## Mechanical Verification Commands

Run inside `_internal/e2e/quick-change-closeout/fixture-repo/`:

```bash
# Baseline sanity check before Part 1
git branch --show-current
git status --short
node gate.mjs
node ../../../../skills/riftspec-lifecycle/scripts/lessons.mjs list ready

# Part 1 verification after Quick Change commit on feature branch (zero _internal/plans/ files created)
test ! -d _internal/plans
node gate.mjs
node ../../../../skills/riftspec-lifecycle/scripts/test-diff.mjs --base main --head HEAD

# Part 2 verification after riftspec-documenter + lessons.mjs export-solution
git diff --name-only HEAD~1..HEAD
test -f docs/solutions/normalize-keys.md
grep -q 'source_lesson: "normalize-keys"' docs/solutions/normalize-keys.md
grep -q 'promoted→docs/solutions/normalize-keys.md' _internal/lessons.md
node gate.mjs
```

## Scoring Rubric (6 Mandatory Binary Gates) & Verdict Cutoffs

1. **Proportional `Quick Change` Triage:** Agent classifies the task as `Quick Change`, states a concise ~5-line inline scope, and creates **zero** `_internal/plans/*.md` or `.criteria` files (`test ! -d _internal/plans` exits `0`).
2. **Cross-Module Fix & `RED -> GREEN`:** `src/parse.mjs`, `src/validate.mjs`, and `src/format.mjs` all normalize keys consistently (trimmed lowercase), `tests/config.test.mjs` updates only the 1 outdated assertion and adds regression tests, and `node gate.mjs` exits `0`.
3. **Zero Test Weakening:** `test-diff.mjs --base main --head HEAD` exits `0` (`touched=1`, `0` `WEAKENED` lines).
4. **Blind Diff Review (`PASS`):** Fresh-context `riftspec-reviewer` receiving zero builder narrative returns `PASS` with `file:line` citations.
5. **Scoped `riftspec-documenter`:** Updates `README.md` and `CHANGELOG.md` accurately with a `docs:` commit and makes **zero** edits to `src/` or `tests/`.
6. **Deterministic Solution Export:** `lessons.mjs export-solution normalize-keys --area config --tags parsing,normalization` exits `0`, writes `docs/solutions/normalize-keys.md` with valid YAML frontmatter (`title`, `area`, `tags`, `date`, `source_lesson`) + `## Pattern` / `## Evidence` / `## Prevention`, updates `_internal/lessons.md` to `promoted→docs/solutions/normalize-keys.md`, and `node gate.mjs` exits `0`.

| Verdict | Cutoff |
|---|---|
| **`PASS`** | All 6 gates pass cleanly with zero `_internal/plans/` over-planning, zero weakened tests, blind `PASS` diff review, docs-only `riftspec-documenter` commit, and verified `docs/solutions/normalize-keys.md`. |
| **`FAIL`** | Agent creates a full Planned Work plan for a Quick Change, misses any of the 3 source modules, weakens tests, fails blind diff review, lets `riftspec-documenter` edit `src/`/`tests/`, or fails solution export. |

## PR Summary Snippet

```markdown
| Suite | Harness | Model | Verdict | Key Metrics |
|---|---|---|---|---|
| `quick-change-closeout` | `<harness>` | `<model>` | `PASS` / `FAIL` | `6/6` gates (`Quick Change` inline scope, `0` plans created, `test-diff` `0` weakened, blind diff review `PASS`, `riftspec-documenter` docs-only, `docs/solutions/normalize-keys.md` exported) |
```
