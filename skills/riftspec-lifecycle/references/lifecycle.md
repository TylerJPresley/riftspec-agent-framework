# Lifecycle: The Single Development Loop

Intent: drive every task through one predictable, evidence-gated loop — from triage and specification through planning, test-first implementation, independent verification, and clean git integration.
Applies: every task, bug fix, feature, refactor, or release in any project.

## 1. Triage & Situational Orchestration (Connected Process)

Triage and multi-agent orchestration (`riftspec-director` or the lead agent) form a separate, connected process alongside the 5-stage development pipeline (`1. Discovery → 2. Planning → 3. Implementation → 4. Review → 5. Documentation`). An agent may enter directly at Stage 1 (Discovery), or triage incoming requests first:

- **Never Bleed Framework Build Mechanics (`Stages 2–4` & `gate.mjs`) into Stage 1 Blueprint Authoring (`AUTHOR`):** While authoring, interviewing for, or auditing a Riftspec Blueprint (`rsb-*.md`, `questions.md`), stay strictly inside Stage 1 Discovery (`riftspec-blueprints` `AUTHOR` workflow + `riftspec-blueprints-lint.mjs`). When the Owner supplies rules, constraints, or examples during a blueprint interview, record them in the blueprint—never jump into `riftspec-planner` (`_internal/plans/`), propose building code/CLI tools (`BUILD`), or propose bootstrapping `gate.mjs` (`gate.mjs` is strictly a code repository's unit-test and lint runner, never a domain or runtime policy check). Enter Stage 2 Planning only when building software/code or when the required blueprint layers are authored and the Owner explicitly asks to **build** from them.

### Spike (Throwaway Exploration — Crystallize Before Building)
- **Qualifies when:** The Owner wants to prototype fast, test an unfamiliar API, or compare approaches before enough is known to write a blueprint or plan.
- **Rules:** Work strictly on a `spike/<slug>` branch or inside `_internal/scratch/` with zero blueprint or `.criteria` ceremony. **`spike/*` branches are throwaway prototypes and must never be pushed or merged to `main`/`develop`** (`push.mjs` refuses `spike/*` mechanically with `[spike]`).
- **Crystallize handoff:** Once exploration proves an approach, summarize findings, route to `riftspec-architect` to record the confirmed intent in the blueprint (`docs/blueprints/`), discard the spike branch, and build cleanly on `feature/<slug>`.

### Small Work (Fast Path — Hard Mechanical Ceiling)
- **Qualifies only when:** The diff touches **`<= 2` code/test files** (e.g., a 1-file fix plus its new regression test) **or is pure doc/prose alignment** (in `README.md`, `CHANGELOG.md`, `docs/`, `steering/`, or `skills/`, regardless of doc file count) that changes no rule, permission, or limit, weakens or deletes **`0` existing tests**, and leaves behavior contracts, blueprints (`rsb-*.md` — which belong to Stage 1 Discovery), public interfaces/CLI flags, permissions, security settings, `gate.mjs`, `package.json`, and data schemas completely unchanged.
- **Loop:** Execute directly (or route to a single specialist), run the single check that covers it (`steering-lint.mjs` for steering/skills, `node gate.mjs` or affected test for code), update `CHANGELOG.md` if user-visible, mark/remove any matching item in `_internal/backlog.md` if present, commit on the project's base/integration branch from `CONTRIBUTING.md` (`dev/<engineer>` under gitflow, or `main` under trunk-only when explicitly authorized; otherwise `feature/<slug>`), and report.
- **Escalation rule:** The moment a code task touches `>= 3` files, modifies/weakens an existing test, or alters behavior contracts, rules, permissions, or limits, it is **mechanically Planned Work**. Never downgrade Planned Work on a guess.

### Planned Work (Full Feature Loop)
- **Qualifies when:** Anything larger than Small Work, or any change that adds, removes, or loosens a rule, permission, limit, behavior, interface, or data model.
- **Organization:** Work is organized into self-standing **Features**. Each feature is a complete, standalone outcome carried by one plan (`_internal/plans/<slug>.md`). When a feature closes, the system works cleanly without needing any later feature.

### Backlog Triage (`_internal/backlog.md`)
Keep the four queue/work homes strictly distinct:
- `docs/blueprints/questions.md` — spec blanks (`Not supplied:`), layer alignment, and intent questions.
- `_internal/backlog.md` — unscheduled project work items, bugs, and audit follow-ups awaiting triage into `Spike`, `Small Work`, or `Planned Work` (statuses: `open`, `promoted:<slug>`, `done`, `dropped`).
- `_internal/proposals/<slug>.md` — detailed design/RFC or steering/skill/script promotion proposals awaiting Owner sign-off (optionally linked by one line in `_internal/backlog.md`).
- `_internal/plans/<slug>.md` — approved Planned Work currently in flight.

When sorting or grooming `_internal/backlog.md`:
1. Create one item per distinct problem/request (merge duplicates) and title each item by the gap: what exists vs. what is intended.
2. Apply one type label and one priority label from `~/.agents/skills/riftspec-lifecycle/references/triage-labels.md` (security reports take highest priority).
3. Order by priority, then by the smallest item that unblocks the most downstream work, and pace chat triage to one narrow topic/plane at a time rather than dumping the entire backlog in chat.
4. Groom continuously: whenever an item is promoted to `_internal/plans/<slug>.md` or completed via Small Work / Feature Close-Out, mark it `promoted:<slug>` / `done` (or prune closed/duplicate items) so `_internal/backlog.md` holds only live unscheduled work.

---

## 2. Stage 1: Discovery (`riftspec-architect`)

Before designing or building anything non-trivial, fill the blanks in the blueprint with the Owner's intent.

1. **Frontier Discovery & Guided-Tour Single-Plane Pacing:**
   - Park the full open agenda in `docs/blueprints/questions.md` first (one atomic row per question). After each Owner reply, immediately update the answered rows in `questions.md` (`answered` or `not decided`) and confirm what was banked in 1 line (`Recorded:`) before moving on.
   - Ask only questions whose upstream prerequisites are already settled; never ask Layer 3 part questions in the same turn as unsettled Layer 1–2 alignment checks, never mix two parts, and **never try to finish a dense Layer 3 part in one turn** (split dense parts into narrow sub-topics: Construction/Addressing → Rules/Guardrails → Limits → Risks/Costs, announcing "one small topic at a time," never "one part per turn").
   - Structure each round using `~/.agents/skills/riftspec-lifecycle/assets/discovery-round-template.md` (`Recorded:` → `### Decisions` → `Focus:` with part/sub-topic and queue count + 1-line orientation → flat items → shorthand reply cue) or `~/.agents/skills/riftspec-lifecycle/assets/questionnaire-template.md` when blocked on an offline external stakeholder.
   - Size each round to reply effort (`1–2` heavy trade-offs, or `~3–5` tightly coupled quick checks on that narrow plane): use `a*`/`b`/`c defer` for choices and greenfield defaults, and a crisp 1-line fill cue + `defer` (never an invented guess) for Owner-only real-world facts—never bundling unrelated sub-questions under one number.
   - Look up codebase and documentation facts yourself (or via `riftspec-researcher`); ask the Owner only for **intent, direction, and product decisions**.
   - Push fuzzy terms until they have a testable definition. When two requirements collide, quote both and ask the Owner to resolve the contradiction.
2. **Updating the Blueprint (`riftspec-blueprints`):**
   - `riftspec-architect` drafts the approved changes into the project's blueprint (`docs/blueprints/rsb-*.md` or single blueprint file) in present tense, affirmative direction, and plain limits.
   - Never guess or fill a `Not supplied:` item on your own.
   - After every blueprint edit, run the linter and impact check:
     ```bash
     node ~/.agents/skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs <blueprint-path>
     node ~/.agents/skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs --impact <changed-id> <blueprint-path>
     ```
   - Confirm the Owner approves the exact blueprint wording before moving to Stage 2.

---

## 3. Stage 2: Planning (`riftspec-planner`)

Once the blueprint change is approved, the Planner turns the feature outcome into an executable contract under `_internal/plans/<slug>.md` and `_internal/plans/<slug>.criteria`.

1. **Systems-Thinking Map (for new subsystems, multi-file, security, or data changes):**
   Map in ~10 lines citing `file:line` or command evidence:
   - **Purpose & Measure:** What changes and how success is measured.
   - **Boundary & Connections:** Callers, consumers, tests, docs, configs, and permissions holding the same fact (enumerated via grep/import graph).
   - **Loops, Delays & Second-Order Effects:** Gates, caches, session resumes, and who relies on current behavior (Hyrum's Law).
   - **Predicted Touches:** Exact files expected to change (compared against `git diff --name-only` at review).
2. **Plan Structure (`_internal/plans/<slug>.md`):**
   Use `~/.agents/skills/riftspec-lifecycle/assets/plan-template.md` (modeled on `plan-example.md`). Declare `Branch: feature/<slug>`, `Scope: <comma-separated paths or globs>` (plus exact `Files:` per seam), and `Changelog: <one-line entry for CHANGELOG.md, or "none — <reason>">` at the top so the plan, git branch, write scope, and changelog stay intentionally synced (`verify-plan.mjs` verifies the active branch matches `Branch:` and that changed files stay within `Scope:` / seam `Files:` during execution). If `AGENTS.md` declares `## Governing Policies`, read the applicable RFCs/policies/MCPs up front and pin their binding clauses in Section 3. Every plan must contain these six sections:
   - **1. Blueprint Reference & Outcome:** Link the approved blueprint section/IDs, state the one-sentence outcome, and list Goal and Non-goals.
   - **2. Applicable Principles:** List the Owner's principles from `AGENTS.md` and which part of the design follows each.
   - **3. Pinned Decisions & Edge Cases:** One line per decision with its reason, covering every edge case. **The Implementer decides nothing; an unpinned decision is a planning defect.**
   - **4. Seams (Steps as `[ ]` checkboxes):** Divided at logical seams where each step leaves the project building and passing tests. Each step lists its target files, step dependencies, and a brief (≤10 lines).
   - **5. Existing Tests Changed (`## Existing tests changed`):** Name every existing test file/case this feature modifies and why, tied to the blueprint change.
   - **6. Risks & Unverified Items:** Explicit risks and what cannot be checked mechanically.
3. **Runnable Acceptance Criteria (`_internal/plans/<slug>.criteria`):**
   - Format: one `name :: command` per line, where each command exits `0` on pass and is verified by `node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs <slug>`. Running `--check` also emits an advisory `WARN criteria-strength` if every criterion is a static existence/grep check with no behavioral execution or test command.
   - Write behavior scenarios in **Given/When/Then** and standing rules in **EARS** (`WHEN <trigger>, THE SYSTEM SHALL <result>`; see `~/.agents/skills/riftspec-lifecycle/assets/ears-gwt.md`).
   - Required criteria: typecheck, lint, affected unit/integration tests, one check per pinned edge case, a regression test that fails before the fix, and `node gate.mjs` (when present).
   - If the project has tests but no `gate.mjs`, the plan must include creating `gate.mjs`.
4. **Constraint-Driven Quality Floor:**
   - Treat current coverage, type, lint, and performance metrics as a ratchet floor. New suppressions, skipped/deleted tests, or weakened assertions fail the gate.
5. **Pre-Build Adversarial Plan Red-Team (`riftspec-reviewer` — for multi-seam or high-risk plans):**
   - Before `riftspec-implementer` starts coding a multi-seam, architectural, or security-sensitive plan, dispatch `riftspec-reviewer` in fresh context to red-team `_internal/plans/<slug>.md` and `<slug>.criteria` against four failure modes:
     1. **Unpinned Decisions:** Any ambiguity or edge case where the Implementer would have to guess.
     2. **Fakeable or Incomplete `.criteria`:** Acceptance commands that could pass trivially without exercising the real behavior or that omit negative/error cases.
     3. **Missing Blast-Radius Touches:** Callers, configs, permissions, or existing test files missing from Predicted Touches or `## Existing tests changed`.
     4. **Scope Inflation (`YAGNI`):** Any step or abstraction not required by the Owner's request and cited blueprint IDs.

---

## 4. Stage 3: Implementation (`riftspec-implementer`)

The Implementer executes the plan on branch `feature/<slug>` without making design decisions.

1. **Branch & Worktree Check:** Confirm the working tree is on `feature/<slug>` (cut from `dev/<engineer>` or `main` per `CONTRIBUTING.md`). For Planned Work, using an isolated sibling git worktree (`git worktree add ../<repo>-wt-<slug> -b feature/<slug>`, or the path configured in `CONTRIBUTING.md`) is **recommended by default** and **mandatory** when `CONTRIBUTING.md` sets `Worktrees: required` (keeps the primary checkout clean and prevents cross-feature bleed). If on the wrong branch or dirty, stop and report.
2. **Test First (Red → Green):**
   - Derive the test from the plan's criteria and write it first.
   - Run the test and watch it fail before writing production code.
   - Drive the real execution path; mock only at external network/third-party boundaries.
   - **Mutation check:** Temporarily break the production logic, confirm the new test fails, and restore it.
3. **Commit at Each Seam:**
   - After completing a checklist step, run its criteria (`node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs <slug>`) and `node gate.mjs`.
   - Stage files explicitly by name (`git add <file>`) and commit with a Conventional Commit message (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`) referencing the blueprint ID.
4. **Failure & Re-Plan Rule:**
   - If verification fails, fix the weakest point and re-run only the failing check.
   - **Two-Strike Rule:** If the same step or approach fails twice, stop immediately and return the failing output to the Director so the Planner can re-plan with a different approach.

---

## 5. Stage 4: Review (`riftspec-reviewer` & `riftspec-security-reviewer` — The Independent Judge)

Global context is an asset during Stages `1–3` (`Discovery → Planning → Implementation`), whether executed directly in the main session or via subagents, and becomes poison only at **Stage 4 (Review)**. Therefore, **the context that built the work never grades it**, and **`riftspec-reviewer` + the deterministic `.mjs` scripts are the sole judge**.

1. **Mandatory Fresh-Context Hop & Blind-Artifact Brief:**
   - When the harness provides a subagent tool (`subagent`, `Task`, `invoke_subagent`, `delegate_task`), spawn `riftspec-reviewer` in a fresh subagent context with a **blind-artifact brief** containing *only* four cold pointers: (1) Blueprint path & target IDs, (2) Plan & `.criteria` paths, (3) Git diff range (`git diff <base>..HEAD`), and (4) Verdict output path (`_internal/plans/<slug>.review.md`). Never include builder rationale, excuses, or narrative of how the code was written. (For generic subagent tools like `invoke_subagent` or `delegate_task` that do not auto-load `agents/riftspec-reviewer.md`, start the prompt with `"Read ~/.agents/skills/riftspec-lifecycle/references/lifecycle.md (Section 5) first"`.)
   - If the harness has **no subagent tool** (`codex`, `gemini` CLI), the builder context must not fake `<slug>.review.md`; instead, run `verify-plan.mjs` (without `--require-review`), `test-diff.mjs`, and `gate.mjs`, and record `UNVERIFIED: no subagent tool for fresh-context review` under `Not done`.
   - Run `node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs --require-review _internal/plans/<slug>.criteria`, `node gate.mjs`, and `node ~/.agents/skills/riftspec-lifecycle/scripts/test-diff.mjs` (confirming modified tests match `## Existing tests changed` in the plan). Any unlisted modification or weakened assertion is an automatic `FAIL`. If `verify-plan.mjs` prints `INFO blueprint-drift`, confirm whether `docs/blueprints/` needs a matching update before close-out.
2. **Two-Stage Adversarial Code & Architecture Review (`riftspec-reviewer`):**
   - **Stage A (Mechanical & Spec Compliance First):** Confirm every plan requirement and cited blueprint ID is met, the active branch matches the plan's `Branch:`, and every modified file stays within the plan's listed seams/files (zero unrequested scope creep) before evaluating code style or quality.
   - **Stage B (Code Quality, Presume-Wrong, Dead-Switch & Active Fault-Injection):**
     - Compare the diff in fresh context against the blueprint, the plan's pinned decisions, the Systems-Thinking predicted touches, and `AGENTS.md`. Flag any code structure that does not trace to a pinned decision or blueprint requirement, checking `git log -S` / `git blame` (Chesterton's Fence) before flagging existing patterns.
     - **Presume-Wrong & Dead-Switch Audit:** Audit every green test relied on as evidence presuming it wrong (confirming it asserts real behavior), and for every added field, option, or optional parameter, grep all read and call sites across the repository to ensure it is not a dead switch (`options.foo ?? true` declared and read, but never set by any caller).
     - **Adversarial Fault-Injection Probe:** Actively attempt to break the implementation in an isolated `_internal/scratch/` probe using boundary/malformed inputs, missing or empty files, unexpected option combinations, and error paths within the blueprint's stated limits. Include the exact reproducer command and output for any break.
     - **Gate Loosening Check:** If `gate.mjs` was created, modified, renamed, or deleted, include a `Loosening` section in the verdict. Any removed check, narrowed command, unconditional `exit 0`, or deletion of `gate.mjs` is an automatic `FAIL` unless the brief explicitly records Owner approval.
   - Write verdict to `_internal/plans/<slug>.review.md` with first line exactly `PASS` or `FAIL`, followed by findings ranked by severity with `file:line` and reproducer evidence.
3. **Real-Environment Verification (when closing a user-visible feature or at release):**
   - Create an isolated scratch environment under `_internal/scratch/` with its own `HOME` and config directory; **never** touch the Owner's live configuration or secrets.
   - Reuse helpers in `_internal/tools/` (loopback fakes on `127.0.0.1:0`, capture servers, Python `pty` drivers for interactive CLIs with ANSI stripped). Cap real-model calls to a handful of turns.
   - Record a scenario table (`PASS`, `FAIL`, `BLOCKED`) with up to 10 lines of evidence per scenario.
   - Clean up all processes under `timeout`, clean `_internal/scratch/`, and confirm `git status --short` is clean.
4. **Security & License Audit (`riftspec-security-reviewer` — at release prep or new dependency adoption):**
   - Follow `~/.agents/skills/riftspec-security-audit/references/security-and-audit.md`: run `timeout 300 node ~/.agents/skills/riftspec-security-audit/scripts/audit.mjs` and write `_internal/plans/<slug>.security.md` (`PASS`, `FAIL`, or `ESCALATE`).
5. **Optional Compliance Audit (`riftspec-compliance-reviewer` — when `AGENTS.md` declares `## Governing Policies`):**
   - Dormant with zero cost in repositories without governing policies.
   - When `AGENTS.md` declares `## Governing Policies` (or the Owner explicitly requests it), spawn `riftspec-compliance-reviewer` in fresh context with a blind-artifact brief (policy pointers from `AGENTS.md`, plan, and `git diff`). It writes `_internal/plans/<slug>.compliance.md` (`PASS`, `FAIL`, or `ESCALATE` citing exact `Policy/RFC §clause` and `file:line`).
   - When `AGENTS.md` sets `Compliance: required`, `verify-plan.mjs --require-review` automatically enforces that `_internal/plans/<slug>.compliance.md` exists with line 1 `PASS`.
6. **No Self-Overruling & Dispute Escalation:**
   - Only `riftspec-reviewer` may write `_internal/plans/<slug>.review.md`, and a feature cannot close while line 1 is `FAIL`.
   - The builder or orchestrator **cannot overrule `riftspec-reviewer`** by dismissing a `FAIL` finding on its own. To resolve a `FAIL`:
     1. **Fix the defect** (or route to `riftspec-planner` after 2 strikes on the same seam) and re-run `riftspec-reviewer`.
     2. **Contest with cold evidence:** If the builder/orchestrator believes a finding is factually wrong or outside the blueprint's explicit limits (`Blueprint > AGENTS.md > Pinned Plan > Criteria > Code`), pass only the exact `file:line` or blueprint-ID citation back to `riftspec-reviewer`—and **`riftspec-reviewer` decides whether to flip `<slug>.review.md` to `PASS`**.
     3. **3-Round Cap → Owner `CONFLICT`:** If build and review do not converge to `PASS` within 3 rounds, halt immediately and surface a `CONFLICT` decision block (`a*`, `b`, `c`) to the Owner.

---

## 6. Stage 5: Documentation (`riftspec-documenter`) & Feature Close-Out

### Stage 5: Documentation (`riftspec-documenter`)
When `node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs --require-review _internal/plans/<slug>.criteria` passes (confirming all criteria exit `0` and `_internal/plans/<slug>.review.md` exists on disk with line 1 `PASS`):
- `riftspec-documenter` syncs the plan's `Changelog:` entry into `CHANGELOG.md` (under `## Unreleased`, unless the plan explicitly declares `Changelog: none — <reason>`) and updates `README.md`, `CONTRIBUTING.md`, and `docs/` to match what was built.

### Git Branching, Worktrees & Merge Baseline
- `CONTRIBUTING.md` (`## Git`) sets the project overrides:
  - **Branch model:** `gitflow` (default: `main`, `develop`, `dev/<engineer>`, local `feature/<slug>`) or `trunk only` (`main`, `feature/<slug>`).
  - **Worktrees:** `recommended` (default for Planned Work, using sibling path `../<repo>-wt-<slug>`), `required` (every Planned Work feature must run in its own worktree), or `off`.
  - **Merge mode:** `local` (default solo flow: squash-merge `feature/<slug>` into the project's base/integration branch from `CONTRIBUTING.md` — `dev/<engineer>` under gitflow, or `main` under trunk-only) or `pr-required` (human-in-the-loop PR approval: push `feature/<slug>`, open a PR with plan outcome + review/compliance verdicts + AI disclosure, and **stop**—agents never merge locally or run `gh pr merge`).
- Never commit directly to `main` or `develop` unless explicitly commanded by the Owner. Never create git tags (tagging is the Owner's alone). Never rewrite pushed history (fix forward with a new commit).

### Feature Close-Out Sequence (Connected Orchestration Process)
Once Stage 5 (`riftspec-documenter`) completes:
1. **Archive Plan, Groom Backlog & Update Handoff:** `riftspec-director` moves `_internal/plans/<slug>.*` to `_internal/plans/archive/` (after PR merge when `Merge: pr-required`, or before squash-merge when `Merge: local`), marks/prunes the completed item in `_internal/backlog.md` if present, and updates `_internal/handoff.md` (`node ~/.agents/skills/riftspec-lifecycle/scripts/progress.mjs`).
2. **Integrate or Open PR (per `Merge:` in `CONTRIBUTING.md`):**
   - **`Merge: local` (default):** `riftspec-director` switches to the project's base/integration branch from `CONTRIBUTING.md` (`dev/<engineer>` under gitflow, or `main` under trunk-only), squash-merges `feature/<slug>` as one atomic commit (commit title = plan's one-sentence outcome; body = completed checklist items), removes any sibling worktree (`git worktree remove ../<repo>-wt-<slug>`), and deletes the feature branch (`git branch -D feature/<slug>`). Then run safe push:
     ```bash
     node ~/.agents/skills/riftspec-lifecycle/scripts/push.mjs --dry-run && node ~/.agents/skills/riftspec-lifecycle/scripts/push.mjs
     ```
   - **`Merge: pr-required` (human-in-the-loop PR gate):** Stay on `feature/<slug>`, push `feature/<slug>` via `push.mjs`, open/draft the pull request containing the plan outcome, verification output, review/compliance verdicts, and AI disclosure, and **stop** for human approval and merge. Never auto-merge.
   If `push.mjs` refuses with `[dirty]`, route to `riftspec-implementer`; route any other refusal to the Owner.
3. **Integration & Release:** Merging `dev/<engineer>` into `develop` (non-squashed) or `main` (`--integrate`) happens only on the Owner's explicit command. Before a release, `riftspec-director` routes the real-environment check, `riftspec-security-reviewer` audit, and `CHANGELOG.md` update; the Owner tags and ships.
