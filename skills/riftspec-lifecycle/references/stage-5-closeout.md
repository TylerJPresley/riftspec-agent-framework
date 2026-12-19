# Stage 5: Documentation, Close-Out & Compounding

Intent: align repository documentation with built code, integrate or open a PR cleanly per `CONTRIBUTING.md`, clean up worktrees and working state, and capture durable institutional fixes.
Applies: after `verify-plan.mjs --require-review` exits `0` for Planned Work, and during retrospectives or release preparation.

## 1. Stage 5: Documentation (`riftspec-documenter`)

Trigger `riftspec-documenter` only after:
```bash
node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs --require-review _internal/plans/<slug>.criteria
```
exits `0` (confirming all criteria pass, `_internal/plans/<slug>.review.md` is `PASS` at `HEAD`, `test-diff.mjs --plan` is clean, and any required security/compliance verdicts pass).

- `riftspec-documenter` syncs the plan's `Changelog:` entry into `CHANGELOG.md` (under `## Unreleased`, unless the plan declares `Changelog: none — <reason>`).
- Updates `README.md`, `CONTRIBUTING.md`, and `docs/` to match exact built paths, commands, flags, and behaviors (updating `AGENTS.md` only when the brief records explicit Owner direction).
- Confirms whether any `INFO blueprint-drift` nudge requires a matching update via `riftspec-architect`.
- Commits doc seams with `docs:` Conventional Commits.

---

## 2. Git Branching, Worktrees & Merge Baseline (`CONTRIBUTING.md ## Git`)

Honor the project overrides declared under `## Git` in `CONTRIBUTING.md`:
- **Branch model:** `gitflow` (default: `main`, `develop`, `dev/<engineer>`, local `feature/<slug>`) or `trunk only` (`main`, `feature/<slug>`).
- **Worktrees:** `recommended` (default for Planned Work, sibling `../<repo>-wt-<slug>`), `required` (every Planned Work feature must run in its own worktree), or `off`.
- **Merge mode:** `local` (default solo flow: squash-merge `feature/<slug>` into the base/integration branch — `dev/<engineer>` under gitflow, or `main` under trunk-only) or `pr-required` (human-in-the-loop PR approval: push `feature/<slug>`, open a PR with plan outcome + verification + review/compliance verdicts + AI disclosure, and **stop**—agents never merge locally or run `gh pr merge`).

Standing git limits: never commit directly to `main` or `develop` without explicit Owner command, never create git tags (tagging is the Owner's alone), never rewrite pushed history (fix forward with a new commit), and never carry a prior push approval forward to follow-up visual or layout tweaks—every visual iteration returns to local preview until explicitly approved again.

---

## 3. Feature Close-Out Sequence (`riftspec-director`)

Once `riftspec-documenter` completes:
1. **Archive Plan, Groom Backlog & Update Handoff:**
   - Move `_internal/plans/<slug>.*` to `_internal/plans/archive/` (before squash-merge under `Merge: local`, or after PR merge under `Merge: pr-required`).
   - Mark/prune the completed item in `_internal/backlog.md` if present.
   - Update `_internal/handoff.md`:
     ```bash
     node ~/.agents/skills/riftspec-lifecycle/scripts/progress.mjs
     ```
2. **Integrate or Open PR & Clean Worktree:**
   - **`Merge: local` (default):**
     1. Switch to the project's base/integration branch (`dev/<engineer>` under gitflow, or `main` under trunk-only).
     2. Squash-merge `feature/<slug>` as one atomic commit (commit title = plan's one-sentence outcome; body = completed checklist items).
     3. Clean up the sibling worktree and delete the feature branch via `worktree.mjs`:
        ```bash
        node ~/.agents/skills/riftspec-lifecycle/scripts/worktree.mjs clean <slug> --delete-branch
        ```
        (Or manually: `git worktree remove ../<repo>-wt-<slug> && git branch -D feature/<slug>`.)
     4. Run safe push:
        ```bash
        node ~/.agents/skills/riftspec-lifecycle/scripts/push.mjs --dry-run && node ~/.agents/skills/riftspec-lifecycle/scripts/push.mjs
        ```
   - **`Merge: pr-required` (human-in-the-loop PR gate):**
     1. Stay on `feature/<slug>` and push via `push.mjs --dry-run && push.mjs`.
     2. Open/draft the pull request with the plan outcome, verification output, review/compliance verdicts, and AI disclosure, then **stop** for human approval and merge. Never auto-merge.
     3. After the PR merges, run `node ~/.agents/skills/riftspec-lifecycle/scripts/worktree.mjs clean <slug> --delete-branch` and archive `_internal/plans/<slug>.*`.
   - **Push refusals:** If `push.mjs` refuses with `[dirty]`, route to `riftspec-implementer`; route any other refusal (`[protected]`, `[spike]`, `[ahead]`) to the Owner.
3. **Integration & Release Cutover Checklist:**
   - Merging `dev/<engineer>` into `develop` (non-squashed) or `main` (`push.mjs --integrate`) happens only on the Owner's explicit command.
   - Before cutting a tagged release, verify all five items and hand off to the Owner for tagging and publishing (agents never run `git tag`):
     1. **Version parity:** Package manifest, canonical version source (`vision.md` or `package.json`), README, and any embedded skill versions agree cleanly.
     2. **`CHANGELOG.md`:** Move `## Unreleased` items under the new SemVer heading + ISO date (`Keep a Changelog` format) with any breaking-change migration notes.
     3. **Final deterministic gates:** Clean working tree, `node gate.mjs` exits `0`, and `riftspec-security-reviewer` (`audit.mjs`) reports `PASS` with zero open `NEEDS-DECISION` items.
     4. **Real-environment smoke check:** Executed per [`stage-4-review.md`](stage-4-review.md) Section 4.1 (or explicitly disclosed under `NOT VERIFIED`).
     5. **Owner approval:** Present the final diff summary and verification evidence; wait for the Owner to tag, push, and publish.

---

## 4. Compounding Institutional Knowledge & Periodic Rule Pruning

1. **Exporting Reusable Fixes to `docs/solutions/` (`lessons.mjs export-solution`):**
   - `_internal/lessons.md` is gitignored per-clone memory. When a resolved bug, integration trap, or recurring lesson (`seen >= 3` / `READY`) captures institutional knowledge that every engineer and future `riftspec-planner` session should inherit, export it into a git-tracked note under `docs/solutions/`:
     ```bash
     node ~/.agents/skills/riftspec-lifecycle/scripts/lessons.mjs export-solution <id> [--dir docs/solutions] [--area <area>] [--tags <t1,t2>]
     ```
   - Stage and commit the exported solution note so future Stage 2 Planning passes scan `docs/solutions/` before designing.
2. **Promoting & Pruning Rules:**
   - Promote recurring friction (`lessons.mjs list ready`) to the cheapest durable form: (1) deterministic script check, (2) skill/reference procedure, (3) Ring 1 invariant (last resort).
   - During retrospectives or release prep, prune resolved or superseded entries from `_internal/lessons.md` and propose trimming stale prose rules in project `AGENTS.md` once enforced mechanically by a script.

Return to [`lifecycle.md`](lifecycle.md) for triage and new work.
