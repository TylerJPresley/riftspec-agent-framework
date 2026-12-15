# Stage 3: Implementation (`riftspec-implementer`)

Intent: execute the approved feature plan test-first in vertical tracer bullets on an isolated feature branch/worktree, verifying every seam with fresh evidence and committing cleanly without making design decisions.
Applies: every Planned Work build (and the build step of a `Quick Change`).

## 1. Branch, Worktree (`worktree.mjs`) & Runtime Isolation

1. **Branch & Worktree Setup:** Confirm the working tree is on the plan's `Branch:` (`feature/<slug>`, cut from `dev/<engineer>` or `main` per `CONTRIBUTING.md`). For Planned Work, an isolated sibling git worktree (`../<repo>-wt-<slug>`) is **recommended by default** and **mandatory** when `CONTRIBUTING.md` sets `Worktrees: required`.
   - Provision the worktree deterministically via:
     ```bash
     node ~/.agents/skills/riftspec-lifecycle/scripts/worktree.mjs create <slug>
     ```
     `worktree.mjs create` creates the sibling worktree on `feature/<slug>` and symlinks its gitignored `_internal/` directory back to the primary checkout's `_internal/` so plans, handoffs, decisions, and review verdicts never split-brain. (If managing worktrees manually with `git worktree add`, create that `_internal/` symlink or pass explicit primary-checkout plan paths.)
   - When running parallel worktrees, isolate runtime ports, databases, and temporary directories per worktree.
   - If on the wrong branch or starting from an unexpected dirty tree, stop and report immediately.
2. **Scope & Pin Guardrails:**
   - Stay strictly within the plan's `Scope:` and the active seam's `Files:`. Stop and ask before modifying any unlisted file.
   - Never make unpinned product or architectural decisions. If a decision is missing or existing code contradicts a pinned decision, stop that part and return `CONFLICT` quoting both sides with `file:line`.

---

## 2. Scoped Test-First Discipline (`RED → GREEN`)

1. **Vertical Tracer-Bullet TDD (Deterministic Logic, Parsers, APIs & Bug Fixes):**
   - Build one behavior slice at a time (`RED → GREEN`)—never write a horizontal pile of tests before code.
   - Derive each test directly from the plan's `.criteria`, run it, and watch it fail before writing production code.
   - Implement the smallest correct production code that satisfies the test. When fixing a bug, inspect sibling call paths for the same flaw and fix the whole bug class.
   - Drive the real execution path; mock only at external network or third-party boundaries.
   - Run one **mutation check**: temporarily break the production logic, confirm the new test catches the regression and fails, then restore the production logic.
2. **Pragmatic Visual & Exploration Scope:**
   - For visual UI/layout work or `Spike` exploration, verify via rendered mockups or behavioral end-to-end checks rather than brittle micro-unit selectors.
3. **2-Strike Patch Fallback:**
   - If an `edit`/`patch` fails to apply cleanly, re-read the file before retrying. If the same region fails twice, rewrite the enclosing function or file instead of attempting a third patch.

---

## 3. Fresh-Evidence Verification, Seam Commits & Discoveries

1. **Fresh-Evidence Rule:** Never claim tests or gates pass from memory or an earlier run—run verification *after the last edit* and cite its fresh exit status.
2. **Per-Seam Verification (`--seam <id>`):** After completing seam `<id>`, run the project gate and that seam's criteria:
   ```bash
   node gate.mjs
   node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs --seam <id> _internal/plans/<slug>.criteria
   ```
   Once all seams are built, run the full criteria suite:
   ```bash
   node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs _internal/plans/<slug>.criteria
   ```
3. **Atomic Seam Commits:** Stage files explicitly by name (`git add <file>`) and commit each verified seam with a Conventional Commit message (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`) citing the blueprint ID. Never merge, push, or tag.
4. **Log Surprises & Discoveries:** If implementation uncovers a non-obvious codebase quirk, dead end, or environment constraint, append one factual line to the plan's `Surprises & Discoveries` section so reviewers and future sessions inherit it.

---

## 4. Failure Handling & Two-Strike Architectural Halt

- When verification fails, diagnose and fix all reported errors before re-running only the failing check (never re-run already-passing checks without new edits).
- **Two-Strike Rule:** If the same step or approach fails twice, stop immediately and return the failing output and diagnosis to `riftspec-director` so `riftspec-planner` can re-plan with a different approach.

**Next Stage:** Once all seams are committed and full `verify-plan.mjs` + `node gate.mjs` exit `0`, proceed to [`stage-4-review.md`](stage-4-review.md) (or return to [`lifecycle.md`](lifecycle.md)).
