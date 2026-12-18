# Stage 4: Independent Review (`riftspec-reviewer`, Security & Compliance)

Intent: judge finished work in a fresh, unpoisoned context paired with deterministic verification scripts so the agent that built the code never grades its own work.
Applies: every Planned Work feature before Stage 5 Close-Out, lightweight diff review for `Quick Change`, standalone audits, dependency adoption, and release preparation.

## 1. Mandatory Fresh-Context Hop & Blind-Artifact Brief

Global context is an asset during Stages `1–3` (`Discovery → Planning → Implementation`) and becomes poison at **Stage 4 (Review)**. Therefore, **the context that built the work never grades it**, and **`riftspec-reviewer` + the deterministic `.mjs` scripts are the sole judge**.

- **Blind-Artifact Brief (4 Cold Pointers Only):** When the harness provides a subagent tool (`subagent`, `Task`, `invoke_subagent`, `delegate_task`), spawn `riftspec-reviewer` in a fresh context passing *only*:
  1. Blueprint path & target IDs (or agreed 5-line scope for `Quick Change`)
  2. Plan & `.criteria` paths (`_internal/plans/<slug>.md`, `_internal/plans/<slug>.criteria`)
  3. Git diff range (`git diff <base>..HEAD`)
  4. Verdict output path (`_internal/plans/<slug>.review.md`)
  Include **zero** builder rationale, excuses, or narrative. For generic subagent tools that do not auto-load `agents/riftspec-reviewer.md`, start the brief with `"Read ~/.agents/skills/riftspec-lifecycle/references/stage-4-review.md first"`.
- **Single-Agent Harness Fallback (`codex`, `gemini` CLI):** If the harness has no subagent tool, never fake `_internal/plans/<slug>.review.md`. Run `verify-plan.mjs` (without `--require-review`), `test-diff.mjs --plan _internal/plans/<slug>.md`, and `node gate.mjs`, and report `UNVERIFIED: no subagent tool for fresh-context review` under `Not done`.

---

## 2. Two-Stage Adversarial Code & Architecture Review

### Stage A — Mechanical & Spec Compliance (First)
1. Run deterministic verification read-only:
   ```bash
   node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs _internal/plans/<slug>.criteria
   node gate.mjs
   node ~/.agents/skills/riftspec-lifecycle/scripts/test-diff.mjs --plan _internal/plans/<slug>.md
   ```
   (At close-out, `verify-plan.mjs --require-review _internal/plans/<slug>.criteria` mechanically verifies all `.criteria`, checks `Branch:` and `Scope:`/`Files:` diff sync, validates `Reviewed Commit:` against `HEAD`, auto-runs `test-diff.mjs --plan`, auto-blocks if any sibling `<slug>.security.md` starts with `FAIL` or `ESCALATE`, supports `--require-security`, enforces `Compliance: required` when set in `AGENTS.md`, and prints `INFO blueprint-drift` if code changed without touching `docs/blueprints/`.)
2. Confirm every requirement in the plan and cited blueprint IDs is met, the branch matches `Branch:`, every modified file belongs to the plan's listed seams/files (zero scope creep), every modified existing test is justified under `## 6. Existing tests changed`, and zero assertions are `WEAKENED`. Any unlisted test edit or weakened assertion is an automatic `FAIL`.

### Stage B — Code Quality, Presume-Wrong, Dead-Switch & Fault-Injection (Only After Stage A Passes)
- **Architecture & Chesterton's Fence:** Compare the diff against the blueprint, pinned decisions, predicted touches, and `AGENTS.md`. Flag code structure not traced to a pinned decision or blueprint rule, checking `git log -S` / `git blame` before flagging existing shims or patterns. Verify every finding against exact code at `HEAD`.
- **Stub & Wiring Check:** Verify every new or modified symbol exists, is substantive (zero `TODO`, `NotImplemented`, or placeholder returns), and is wired into real callers.
- **Presume-Wrong Test Audit:** Audit every green test relied on as evidence presuming it wrong—confirm it asserts real behavior rather than a tautology or mock.
- **Dead-Switch Audit:** For every newly added field, option, or optional parameter in the diff, grep all read and call sites across the repo to ensure it is not a dead switch (`options.foo ?? true` read, never set by any caller).
- **Adversarial Fault-Injection Probe:** Actively attempt to break the changed code in an isolated `_internal/scratch/` probe using boundary/malformed inputs, missing or empty files, unexpected option combinations, and error paths within the blueprint's stated limits. Cite the exact reproducer command and output for any break.
- **Gate Loosening Check:** If `gate.mjs` was created, modified, renamed, or deleted, include a `Loosening` section in the verdict. Any removed check, narrowed command, unconditional `exit 0`, or deletion/rename of `gate.mjs` is an automatic `FAIL` unless the brief explicitly records Owner approval.

---

## 3. Verdict File Contract (`_internal/plans/<slug>.review.md`)

Write `_internal/plans/<slug>.review.md` using the standardized contract:
- **Line 1:** exactly `PASS` or `FAIL`
- **Line 2:** `Reviewed Commit: <git rev-parse --short HEAD>` (mechanically verified against `HEAD` by `verify-plan.mjs --require-review`)
- **`### Evidence Quality`:** list `Mechanical` (exact commands + exit codes), `Behavioral` (tests and fault-injection probes), `Independent Judgment` (spec/diff review), and **`NOT VERIFIED`** (explicit disclosure of anything unrun, mocked, or assumed)
- **Findings:** severity-ranked with `file:line` and reproducer commands.

---

## 4. Real-Environment, Security & Optional Compliance Audits

1. **Real-Environment Verification (user-visible feature close-out or release prep):**
   - Create an isolated `_internal/scratch/` environment with its own `HOME` and config directory; never touch the Owner's live config or secrets.
   - Reuse helpers in `_internal/tools/` (loopback fakes on `127.0.0.1:0`, capture servers, Python `pty` drivers for interactive CLIs with ANSI stripped). Cap real-model calls to a handful of turns.
   - Record a scenario table (`PASS`, `FAIL`, `BLOCKED`) with up to 10 lines of evidence per scenario, kill all spawned processes under `timeout`, clean `_internal/scratch/`, and confirm `git status --short` is clean.
2. **Security & License Audit (`riftspec-security-reviewer` — release prep or new dependency adoption):**
   - Follow [`../../riftspec-engineering/references/core/security-and-audit.md`](../../riftspec-engineering/references/core/security-and-audit.md): run `timeout 300 node ~/.agents/skills/riftspec-engineering/scripts/audit.mjs` and write `_internal/plans/<slug>.security.md` (`PASS`, `FAIL`, or `ESCALATE`). `verify-plan.mjs --require-review` automatically blocks on sibling `FAIL`/`ESCALATE` and supports `--require-security`.
3. **Optional Compliance Audit (`riftspec-compliance-reviewer`):**
   - Dormant with zero cost unless `AGENTS.md` declares `## Governing Policies` (or Owner requests it). Receives a blind brief (`AGENTS.md` policy pointers, plan, `git diff`) and writes `_internal/plans/<slug>.compliance.md` (`PASS`, `FAIL`, or `ESCALATE` citing `Policy/RFC §clause` and `file:line`; fail-closed `ESCALATE` if a mandatory MCP/policy is unreachable). Enforced automatically by `verify-plan.mjs --require-review` when `AGENTS.md` sets `Compliance: required`.

---

## 5. No Self-Overruling & Dispute Escalation

- Only `riftspec-reviewer` may write `_internal/plans/<slug>.review.md`, and a feature cannot close while line 1 is `FAIL`.
- The builder or orchestrator **cannot overrule `riftspec-reviewer`** by dismissing a `FAIL` on its own. To resolve a `FAIL`:
  1. **Fix the defect** (or route to `riftspec-planner` after 2 strikes on the same seam) and re-run `riftspec-reviewer`.
  2. **Contest with cold evidence:** Pass *only* the exact `file:line` or blueprint-ID citation (`Blueprint > AGENTS.md > Pinned Plan > Criteria > Code`) back to `riftspec-reviewer`—**`riftspec-reviewer` decides whether to flip `<slug>.review.md` to `PASS`**.
  3. **3-Round Cap → Owner `CONFLICT`:** If build and review do not converge to `PASS` within 3 rounds, halt immediately and surface a `CONFLICT` block (`a*`, `b`, `c`) to the Owner.

**Next Stage:** Once `verify-plan.mjs --require-review _internal/plans/<slug>.criteria` exits `0`, proceed to [`stage-5-closeout.md`](stage-5-closeout.md) (or return to [`lifecycle.md`](lifecycle.md)).
