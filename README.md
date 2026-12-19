# Riftspec Agent Framework

**AI agents:** start with [AGENTS.md](AGENTS.md) for commands, project map and rules.

Version: `0.8.0` (Public Beta) · License: [MIT](LICENSE) · Website: <https://riftspec.com/agent-framework/> · Feedback: [GitHub Issues](https://github.com/TylerJPresley/riftspec-agent-framework/issues)

Harness-agnostic framework for AI coding agents—3-ring progressive context, living blueprints, specialist subagents, and deterministic verification gates.

## Quickstart

Requires Node.js 20+ (Node.js 22+ recommended for blueprint linting) and Git.

```bash
git clone https://github.com/TylerJPresley/riftspec-agent-framework.git && cd riftspec-agent-framework
node scripts/distribute.mjs
```

`distribute.mjs` auto-detects installed harnesses (`kiro`, `pi`, `claude`, `qwen`, `gemini`, `codex`, `opencode`) and opens a checklist before writing anything. Add `--dry-run` for a non-interactive preview, or `--help` for all flags.

Open your coding agent inside any repository and paste one starter prompt:

- **Existing repo (recommended first run — brownfield `EXTRACT`):** `"Run Riftspec EXTRACT on this repo to draft a cited Intent Extraction Brief and ask me the first triage question."`
- **New project (greenfield):** `"Start a Riftspec Blueprint in docs/blueprints/ for this project. Park open questions in docs/blueprints/questions.md and walk me through Layer 1 Vision one focused topic at a time."`
- **Build a feature:** `"Plan and build <feature> from docs/blueprints/. Pin decisions in _internal/plans/<slug>.md and .criteria first, wait for my sign-off, then build test-first and run fresh-context review."`

You should see the agent load the matching Riftspec skill and stop at one focused question or sign-off gate instead of dumping a wall of speculative code. See [Install](#install) for non-interactive/custom-directory flags and [Quality Gate & Testing](#quality-gate--testing) for optional contributor checks (`node gate.mjs`).

## Table of Contents

- [Quickstart](#quickstart)
- [Why AI Coding Agents Drift—and How Riftspec Fixes It](#why-ai-coding-agents-driftand-how-riftspec-fixes-it)
- [How It Works](#how-it-works)
  - [1. Three Rings of Exposure & Mandatory Read Gates](#1-three-rings-of-exposure--mandatory-read-gates)
  - [2. Spec-Driven Development with Riftspec Blueprints](#2-spec-driven-development-with-riftspec-blueprints)
  - [3. The Single Evidence-Gated Development Loop](#3-the-single-evidence-gated-development-loop)
  - [4. Strict Role Separation & Unpoisoned Review Judging](#4-strict-role-separation--unpoisoned-review-judging)
  - [5. Disk Memory (`_internal/`) & Deterministic Scripts](#5-disk-memory-_internal--deterministic-scripts)
- [Supported Tools & Native Layouts](#supported-tools--native-layouts)
- [Install](#install)
- [Usage](#usage)
- [Custom Policies & Team Governance](#custom-policies--team-governance)
- [Core Documentation](#core-documentation)
- [Six Focused Skills](#six-focused-skills)
- [Quality Gate & Testing](#quality-gate--testing)
- [Contributing](#contributing)
- [License](#license)

## Why AI Coding Agents Drift—and How Riftspec Fixes It

Riftspec was born out of two real-world frustrations:
1. **The local-model harness gap:** Commercial cloud harnesses (Claude Code, Kiro, Codex, Gemini CLI) rely on thousands of words of proprietary system-prompt engineering under the hood. When you point a lighter open harness (`pi.dev`, `opencode`, `qwen-code`) at a local or self-hosted model, it lacks that foundational guidance—dumping massive walls of unreadable text, hallucinating tool flags, or wandering into unrequested refactors.
2. **The plan-drift & self-grading problem (even on frontier cloud models):** Even top-tier cloud models drift from the plan during long sessions. Left in a single context window, an agent will guess unstated requirements, over-engineer speculative abstractions, weaken a failing test assertion to get green, and slam the human with a 200-line victory lap that hides what was actually skipped.

Whether you are running a local model on your own hardware or switching between Kiro, Claude Code, Codex, Gemini CLI, Qwen Code, OpenCode, and Pi, the same failure modes appear as a project grows:

- **Walls of text & scope inflation:** Without strict response-length calibration and `YAGNI` boundaries, agents bury the human in filler and build features nobody asked for.
- **Attention dilution:** Once always-on instructions bloat past a compact core budget, models start selectively dropping constraints.
- **Unpinned specs:** What looks like a coding bug is almost always an unstated requirement the agent guessed silently.
- **Self-graded homework:** An agent tasked with both writing and verifying code will happily pass unit tests with convoluted logic—or edit an existing test just to get a green check.
- **Stateless amnesia:** When architectural decisions, plans, and lessons live in chat history, every context reset or harness switch wipes the slate clean.

**You cannot prompt-engineer your way out of statelessness, self-grading bias, and attention dilution. Riftspec pairs frontier-grade foundational harness guidance with artifact and constraint engineering:**

1. **Bring frontier-grade foundational discipline to every harness:** Provide turn classification, parallel tool batching, zero-fluff human-readable replies (`Done D1 / Checked C1 / Not done N1`), and native per-app subagent tool schemas (`agents/{kiro,pi,claude,qwen,opencode}`) so local and cloud models alike stay sharp and concise.
2. **Keep always-on context compact (~3.4k tokens, < 5k cap)** and gate deep methodology behind **Mandatory Read Gates** into focused per-stage files (`stage-1-discovery.md`..`stage-5-closeout.md`) that load only when entering a workflow stage.
3. **Pin intent in a living 3-layer blueprint** ([Riftspec Blueprints](https://riftspec.com/blueprints/)) before writing code—agents never guess an unstated requirement (`Not supplied:`), and a deterministic impact linter traces every spec change down to the exact rules it reopens.
4. **Enforce independent fresh-context judging:** Separate the blueprint architect (`riftspec-architect`), the planner (`riftspec-planner`), the builder (`riftspec-implementer`), and the verifier (`riftspec-reviewer`, `riftspec-security-reviewer`, and optional `riftspec-compliance-reviewer`) into isolated specialist subagents with hard write boundaries, presume-wrong test auditing, and dead-switch grepping.
5. **Move state out of chat and onto disk (`_internal/`)** while shifting every countable, repeatable check out of model tokens and into zero-dependency Node.js (`.mjs`) verification scripts (`verify-plan.mjs`, `test-diff.mjs`, `audit.mjs`, `gate.mjs`).

---

## How It Works

### 1. Three Rings of Exposure & Mandatory Read Gates

Models treat passive `"see docs/foo.md"` links as optional suggestions, yet stuffing every procedure into always-on steering bloats context and degrades compliance ([Core Assertions A1, A6](skills/riftspec-lifecycle/references/vision.md#2-core-assertions-hard-won-lessons)). Riftspec organizes guidance into three concentric rings so agents pay only for the context a task requires:

| Ring | Location | Exposure | Role |
|------|----------|----------|------|
| **Ring 1: Always-On Posture** | [`templates/AGENTS.md`](templates/AGENTS.md) | **100% (Every turn, ~3.4k tokens)** | Single source of truth for non-negotiable behavioral invariants, safety boundaries, and **Mandatory Read Gates** into Ring 3 (deployed as `steering/riftspec.md` for Kiro or a managed root block for every other harness). |
| **Ring 2: Triggered Entry Points** | [`agents/prompts/*.md`](agents/prompts/) & [`skills/*/SKILL.md`](skills/) | **Descriptions at startup; body on demand** | 8 specialist subagent contracts (compiled per app into `agents/{kiro,pi,claude,qwen,opencode}`) and 6 consolidated, self-contained high-signal skills (4 core delivery skills + `riftspec-optimization-loop` & `riftspec-teach`; [Assertion A5](skills/riftspec-lifecycle/references/vision.md#2-core-assertions-hard-won-lessons)). |
| **Ring 3: Self-Contained Skill Docs & Scripts** | [`skills/*/references/`](skills/), [`assets/`](skills/), & [`scripts/*.mjs`](skills/) | **0% until read or executed** | Authoritative lifecycle methodology, domain engineering checklists, starter templates, and deterministic `.mjs` scripts bundled inside each owning skill. |

### 2. Spec-Driven Development with Riftspec Blueprints

A stale specification is worse than no specification ([Assertion A3](skills/riftspec-lifecycle/references/vision.md#2-core-assertions-hard-won-lessons)). Riftspec embeds **[Riftspec Blueprints](https://riftspec.com/blueprints/)** ([`skills/riftspec-blueprints/`](skills/riftspec-blueprints/SKILL.md), maintained upstream in [`TylerJPresley/riftspec-blueprints`](https://github.com/TylerJPresley/riftspec-blueprints)) as its core specification engine.

Every project's specification lives in `docs/blueprints/` across three zoom layers:
- **Layer 1: Vision (`rsb-vision.md`)** — Why the subject exists, actors and outsiders, Given/When/Then value scenarios (`vision-3.1`), success measures, and limits.
- **Layer 2: Structure (`rsb-structure.md`)** — How the system divides into parts, seams between parts, and scenario paths that realize Vision IDs.
- **Layer 3: Detail (`rsb-detail-<part>.md`)** — Rules, concepts/states, limits, and construction for a single part.

Unknowns are explicitly marked `Not supplied:`—agents are forbidden from guessing them and instead interview the Owner in structured discovery rounds. Treat the blueprint as a **living steering wheel**, not a one-time upfront freeze: whenever requirements move, you edit the blueprint first and `riftspec-blueprints-lint.mjs --impact <id>` mechanically cascades only the affected downstream paths and rules. To reverse-engineer or synthesize existing docs, codebases, infrastructure/schemas, or conversations into a cited, Owner-triaged Intent Extraction Brief before authoring, run the `EXTRACT` workflow (`riftspec-blueprints-extract-inventory.mjs` + `riftspec-blueprints-extract-lint.mjs`). To bundle a multi-file stack into one blueprint document preserving IDs, run `riftspec-blueprints.mjs export`; to publish a blueprint (and any supporting references) as prose-first publication Markdown ready for Word or Google Docs, run the `PUBLISH` workflow (`riftspec-blueprints-publish-inventory.mjs` + `riftspec-blueprints-publish-lint.mjs`).

### 3. The Single Evidence-Gated Development Loop

Adopt only the ceremony your task needs (**Four-Lane Proportionality Ladder** in [`skills/riftspec-lifecycle/references/lifecycle.md`](skills/riftspec-lifecycle/references/lifecycle.md)):
- **`Spike` (`spike/<slug>`):** Throwaway exploration prototype with zero blueprint/plan ceremony (mechanically blocked from pushing by `push.mjs`); crystallize proven findings into a blueprint before building on `feature/<slug>`.
- **`Small Work`:** `<= 2` code/test files or pure doc alignment, `0` modified tests, `0` rule/limit/blueprint/interface changes—execute directly, run fresh verification, and stop.
- **`Quick Change`:** Bounded `3–6` code/test files (or `<= 2` modified test assertions for an explicit bugfix/refactor) with zero new architecture, blueprint, rule, limit, permission, public-API, or dependency changes—runs a 3-step lightweight loop (5-line inline scope, vertical `RED → GREEN` + `node gate.mjs` + `test-diff.mjs`, and a lightweight blind `riftspec-reviewer` diff check).
- **`Planned Work`:** `> 6` files or any new architecture, blueprint, rule, limit, permission, public-API, or dependency change—moves through five sharded, evidence-gated stage files (`stage-1-discovery.md`..`stage-5-closeout.md`), with `verify-plan.mjs` checking branch/scope sync, auto-running `test-diff.mjs --plan`, emitting `INFO blueprint-drift`, and warning (`WARN criteria-strength`) on static-only `.criteria`.
- **Team / Regulated Scale:** Opt in via `AGENTS.md` and `CONTRIBUTING.md` (`Worktrees: required`, `Compliance: required`, `Merge: pr-required`).

```mermaid
flowchart LR
    S1["1. Discovery\n(riftspec-architect)"] --> S2["2. Planning\n(riftspec-planner)"]
    S2 --> S3["3. Implementation\n(riftspec-implementer)"]
    S3 --> S4["4. Review\n(riftspec-reviewer / security / compliance)"]
    S4 -->|PASS| S5["5. Documentation\n(riftspec-documenter)"]
    S4 -->|FAIL / 2x Strike| S2
```

- **Stage 1 (Discovery — `riftspec-architect`):** Interviews the Owner one focused plane at a time (`docs/blueprints/questions.md`), updates the blueprint, and runs `riftspec-blueprints-lint.mjs` ([`stage-1-discovery.md`](skills/riftspec-lifecycle/references/stage-1-discovery.md)).
- **Stage 2 (Planning — `riftspec-planner`):** Scans git-tracked `docs/solutions/` (when present), maps callers, `## Governing Policies`, and predicted touches into `_internal/plans/<slug>.md` (`Branch:`, `Scope:`, `Changelog:`) and runnable `.criteria` so every decision is pinned before coding starts. High-risk or multi-seam plans get a fresh-context red-team pass from `riftspec-reviewer` ([`stage-2-planning.md`](skills/riftspec-lifecycle/references/stage-2-planning.md)).
- **Stage 3 (Implementation — `riftspec-implementer`):** Provisions isolated sibling worktrees via `worktree.mjs create <slug>` (`../<repo>-wt-<slug>` with symlinked `_internal/`) and builds vertical tracer-bullet TDD (`RED → GREEN → Mutate`), committing each seam once `node gate.mjs` and `verify-plan.mjs --seam <id>` pass. Two failures on the same approach trigger the **Two-Strike Rule** to re-plan ([`stage-3-implementation.md`](skills/riftspec-lifecycle/references/stage-3-implementation.md)).
- **Stage 4 (Review — `riftspec-reviewer`, `riftspec-security-reviewer`, optional `riftspec-compliance-reviewer`):** Spawns a fresh-context reviewer with a blind-artifact brief (blueprint, plan/criteria, `git diff`—zero builder narrative) to run deterministic gates (`verify-plan.mjs --require-review` auto-running `test-diff.mjs --plan`, `gate.mjs`), presume-wrong test audits, dead-switch grepping, and `_internal/scratch/` fault probes. Harnesses without a subagent tool (`codex`, `gemini` CLI) run the scripts and report `UNVERIFIED` rather than faking blind review ([`stage-4-review.md`](skills/riftspec-lifecycle/references/stage-4-review.md)).
- **Stage 5 (Documentation — `riftspec-documenter`) & Close-Out:** Syncs the plan's `Changelog:` entry into `CHANGELOG.md`, updates repo docs, cleans worktrees via `worktree.mjs clean <slug>`, closes out via `Merge: local` squash-merge or `Merge: pr-required` human-approved PR, and exports reusable institutional fixes to `docs/solutions/` via `lessons.mjs export-solution` ([`stage-5-closeout.md`](skills/riftspec-lifecycle/references/stage-5-closeout.md)).

### 4. Strict Role Separation & Unpoisoned Review Judging

One global specialist roster ([`agents/`](agents/)) governs every project with strict write isolation ([`skills/riftspec-lifecycle/references/roles-and-standing-rules.md`](skills/riftspec-lifecycle/references/roles-and-standing-rules.md)). **`riftspec-reviewer` + the deterministic `.mjs` scripts ARE the judge:** the builder or orchestrator never edits `<slug>.review.md` and cannot unilaterally dismiss a `FAIL` finding (it must either fix the defect, pass a cold `file:line` citation back to `riftspec-reviewer` so *the reviewer* flips `<slug>.review.md` to `PASS`, or escalate a `CONFLICT` to the Owner after at most 3 rounds):

| Role / Specialist | Responsibility | Allowed Writes | Hard Denies |
|-------------------|----------------|----------------|-------------|
| **Main Agent (`riftspec-director` persona)** | Team lead & router (enhanced via `templates/AGENTS.md`) | `_internal/handoff.md`, `backlog.md`, `decisions.md`, `lessons.md`, `plans/archive/**` | Dispatches specialists for Planned Work, Blueprints, Audits & Reviews |
| [`riftspec-architect`](agents/prompts/riftspec-architect.md) | Blueprint architect | `**/rsb-*.md`, `**/*blueprint*.md`, `**/questions.md`, `_internal/research/findings/intent-brief-*.md` | Never guesses `Not supplied:`, no web access, no code/tests/plans |
| [`riftspec-planner`](agents/prompts/riftspec-planner.md) | Systems designer | `_internal/plans/<slug>.md`, `<slug>.criteria`, `_internal/proposals/**` | No shell execution, no code/test/doc edits |
| [`riftspec-implementer`](agents/prompts/riftspec-implementer.md) | Test-first builder | Source code, tests, `gate.mjs`, commits on `feature/<slug>` | Blueprints, `AGENTS.md`, `README.md`, `*.{review,security,compliance}.md` |
| [`riftspec-reviewer`](agents/prompts/riftspec-reviewer.md) | Independent verifier | `_internal/plans/<slug>.review.md`, `_internal/plans/<slug>.plan-review.md`, `_internal/scratch/**` | Read-only on source, tests, blueprints, plans, docs |
| [`riftspec-security-reviewer`](agents/prompts/riftspec-security-reviewer.md) | Supply-chain & security auditor | `_internal/plans/<slug>.security.md`, `_internal/scratch/audit/**` | Read-only on project files; judges `audit.mjs` hits |
| [`riftspec-compliance-reviewer`](agents/prompts/riftspec-compliance-reviewer.md) | Optional RFC & policy compliance auditor | `_internal/plans/<slug>.compliance.md` | Dormant unless `AGENTS.md` declares `## Governing Policies`; read-only on project files |
| [`riftspec-researcher`](agents/prompts/riftspec-researcher.md) | Primary-source investigator | `_internal/research/**` (sources, findings, SHA-256 index) | Never edits code, specs, plans, or repo docs |
| [`riftspec-documenter`](agents/prompts/riftspec-documenter.md) | Documentation keeper | `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/**` | Blueprints (`rsb-*.md`), source code, tests |

### 5. Disk Memory (`_internal/`) & Deterministic Scripts

Continuity lives on disk in `<project>/_internal/` (gitignored, never in chat or `/tmp`):
- **`handoff.md` (`progress.mjs`; `ctx.mjs` for Kiro CLI):** A `<6000`-character state checkpoint read at session start (via the native hook in Kiro and Ring 1 startup guidance elsewhere) and updated before context fullness crosses `30%` (`ctx.mjs` inspects Kiro CLI session state in `~/.kiro/sessions/cli`; other harnesses use their native context indicator).
- **`backlog.md`:** Groomed running list of unscheduled work items, bugs, and follow-ups awaiting triage (`Spike`, `Small Work`, `Quick Change`, or `Planned Work`), keeping large item queues out of chat while keeping `docs/blueprints/questions.md` focused on spec blanks and `_internal/plans/` on active builds.
- **`lessons.md` & `docs/solutions/` (`lessons.mjs`):** Tracks recurring friction. When a pattern is recorded 3 times (`READY`), a retrospective promotes it into a deterministic script check first, a doc/skill second, and an always-on steering rule only as a last resort; `lessons.mjs export-solution <id>` exports durable institutional fixes into git-tracked `docs/solutions/` so future `riftspec-planner` passes scan them before designing.
- **`research/` (`research-index.mjs`):** Durable cache of primary sources and cited findings verified by SHA-256 hash so future sessions never pay tokens to re-research the same API or library.
- **Zero-Dependency Verification Scripts ([`skills/riftspec-lifecycle/scripts/`](skills/riftspec-lifecycle/scripts/), [`skills/riftspec-engineering/scripts/`](skills/riftspec-engineering/scripts/) & [`skills/riftspec-interfaces/scripts/`](skills/riftspec-interfaces/scripts/)):** Pure Node.js (`.mjs`) tools (`verify-plan.mjs`, `test-diff.mjs`, `worktree.mjs`, `hook-helper.mjs`, `audit.mjs`, `riftspec-engineering-verify.mjs`, `riftspec-interfaces-verify.mjs`, `steering-lint.mjs`, `push.mjs`, `progress.mjs`, `lessons.mjs`, `research-index.mjs`, plus optional Kiro CLI diagnostic utilities `ctx.mjs`, `kiro-usage.mjs`, and `usage-breakdown.mjs`) execute mechanical checks and PreToolUse secret/destructive-command guards (`hooks/riftspec-guard-pretool.json`) with zero external `npm` packages.

---

## Supported Tools & Native Layouts

`node scripts/distribute.mjs` deploys directly into each selected tool's native directory in the exact format that tool expects, rewriting internal skill and script paths to that tool's own directory so every deployment is 100% self-contained:

| Target Name | Default Path | Ring 1 Conductor (Always-On) | Ring 2 Specialist Subagents (`agents/<app>/`) | Ring 2 & 3 Self-Contained Skills | Hooks |
|-------------|--------------|------------------------------|-----------------------------------------------|----------------------------------|-------|
| **`kiro`** | `~/.kiro` | `steering/riftspec.md` (from `templates/AGENTS.md`) | `agents/kiro/riftspec-*.json` → `~/.kiro/agents/riftspec-*.json` (8 specialists with Kiro permissions) | `skills/riftspec-*/` (`SKILL.md`, `references/`, `assets/`, `scripts/`) | `hooks/riftspec-handoff-start.json`, `hooks/riftspec-guard-pretool.json` |
| **`pi`** | `~/.pi/agent` | `AGENTS.md` (managed `<!-- RIFTSPEC -->` bottom block) | `agents/pi/riftspec-*.md` → `~/.pi/agent/agents/riftspec-*.md` (8 specialists with Pi tools) | `skills/riftspec-*/` | — |
| **`claude`** | `~/.claude` | `CLAUDE.md` (managed `<!-- RIFTSPEC -->` bottom block) | `agents/claude/riftspec-*.md` → `~/.claude/agents/riftspec-*.md` (8 specialists with Claude tools) | `skills/riftspec-*/` | — |
| **`qwen`** | `~/.qwen` | `QWEN.md` (managed `<!-- RIFTSPEC -->` bottom block) | `agents/qwen/riftspec-*.md` → `~/.qwen/agents/riftspec-*.md` (8 specialists with Qwen tools) | `skills/riftspec-*/` | — |
| **`gemini`** | `~/.gemini` | `GEMINI.md` (managed `<!-- RIFTSPEC -->` bottom block) | — | `config/skills/riftspec-*/` | — |
| **`opencode`** | `~/.config/opencode` | `AGENTS.md` (managed `<!-- RIFTSPEC -->` bottom block) | `agents/opencode/riftspec-*.md` → `~/.config/opencode/agents/riftspec-*.md` (8 specialists) | `skills/riftspec-*/` | — |
| **`codex`** | `~/.codex` | `AGENTS.md` (managed `<!-- RIFTSPEC -->` bottom block) | — | `skills/riftspec-*/` | — |
| **`agents-global`** | `~/.agents` | `steering/riftspec.md` (optional shared store) | `agents/prompts/riftspec-*.md` → `~/.agents/agents/riftspec-*.md` | `skills/riftspec-*/` | `hooks/riftspec-handoff-start.json`, `hooks/riftspec-guard-pretool.json` |
| **Custom (`--add`)** | `<dir>[:<layout>]` | Inferred or specified layout (`pi`, `claude`, `qwen`, `kiro`, `gemini`, `codex`, `opencode`, `agents`, `agents-global`) | Per layout | Per layout | Per layout |

- **Harness capability tiers:**
  - **Full native subagents:** `kiro` (plus native `SessionStart` and `PreToolUse` hooks), `pi`, `claude`, `qwen`, and `opencode` deploy compiled `riftspec-*` specialist profiles alongside root rules and skills.
  - **Root rules + skills mode:** `gemini` and `codex` deploy the fenced Ring 1 block plus all 6 consolidated self-contained skills. Single-agent harnesses with no subagent tool (`codex`, `gemini` CLI) run the deterministic Stage 4 scripts and report `UNVERIFIED: no subagent tool for fresh-context review` instead of pretending a blind review happened.
- **Non-destructive root file registration:** For tools that use a single root instruction file (`AGENTS.md`, `CLAUDE.md`, `QWEN.md`, `GEMINI.md`), `distribute.mjs` appends and updates a fenced `<!-- RIFTSPEC:START --> ... <!-- RIFTSPEC:END -->` block at the bottom of the file, preserving any custom rules or identity text above it. Unchecking the tool cleanly removes only that block.

---

## Install

Requires Node.js 20+ (Node.js 22+ recommended for blueprint linting) and Git.

On first run, `node scripts/distribute.mjs` auto-detects every supported harness directory already present on disk (`~/.kiro`, `~/.pi`, `~/.claude`, `~/.qwen`, `~/.gemini`, `~/.codex`, `~/.config/opencode`) while leaving optional `~/.agents` (`agents-global`) unchecked unless selected.

```bash
# 1. Clone and run the interactive target checklist (↑/↓ move, Space toggle, c add custom dir, Enter confirm)
git clone https://github.com/TylerJPresley/riftspec-agent-framework.git && cd riftspec-agent-framework
node scripts/distribute.mjs
```

Additional CLI options (run `node scripts/distribute.mjs --help` for the full reference):

```bash
# Non-interactive preview of detected or saved targets (zero files written)
node scripts/distribute.mjs --dry-run

# Deploy non-interactively using detected or saved targets (~/.agents/.riftspec-targets.json)
node scripts/distribute.mjs --yes

# Deploy specific built-in targets non-interactively
node scripts/distribute.mjs --yes --targets claude,codex,gemini

# Add a custom target or project directory (optional layout suffix: :pi, :claude, :qwen, :gemini, :kiro, :codex, :opencode, :agents, or :agents-global)
node scripts/distribute.mjs --add ~/.config/my-agent

# Verify deployed targets match the repository manifest and pass steering-lint
node scripts/distribute.mjs --check
```

Unchecking a previously deployed harness (or passing `--remove <target>` / `--uninstall <target>`) automatically reads its `.riftspec-manifest.json` and cleanly uninstalls only the Riftspec-managed files while leaving your other configs, MCP servers, and runtime state untouched.

> [!NOTE]
> **Embedded `riftspec-blueprints` Skill (`v0.6.0`):** This repository ships with [`riftspec-blueprints`](skills/riftspec-blueprints/SKILL.md) `0.6.0` embedded out of the box. If you maintain a local checkout of the standalone [`riftspec-blueprints`](https://github.com/TylerJPresley/riftspec-blueprints) repository, `node scripts/distribute.mjs` automatically syncs from `../riftspec-blueprints/skills/riftspec-blueprints` (or `RIFTSPEC_BP_SOURCE`), or you can sync manually with:
> `node scripts/sync-skill.mjs <path-to-riftspec-blueprints>/skills/riftspec-blueprints --target ./skills`

## Usage

Once deployed, each AI harness automatically loads Ring 1 (`AGENTS.md`, `CLAUDE.md`, `QWEN.md`, `GEMINI.md`, or `steering/riftspec.md`) and discovers Ring 2 skills and subagents from its own deployed `skills/` and `agents/` directories.

### With an agent

Open your coding harness inside any project directory and steer it one goal per session:

- **Existing repo (brownfield `EXTRACT`):** `"Run Riftspec EXTRACT on this repo to draft a cited Intent Extraction Brief and ask me the first triage question."`
- **New project (greenfield blueprint):** `"Start a Riftspec Blueprint in docs/blueprints/ for this project. Park open questions in docs/blueprints/questions.md and walk me through Layer 1 Vision one focused topic at a time."`
- **Build a feature (Planned Work):** `"Plan and build <feature> from docs/blueprints/. Pin decisions in _internal/plans/<slug>.md and .criteria first, wait for my sign-off, then build test-first and run fresh-context review."`
- **Bootstrap project repo files (separate follow-up):** `"Check what standard Riftspec project files are missing in this repo and help me bootstrap AGENTS.md, CONTRIBUTING.md, and gate.mjs."`
- **Triage an unscheduled idea or bug:** `"Log <issue> in _internal/backlog.md and tell me whether it qualifies as a Spike, Small Work, Quick Change, or Planned Work."`

### Verification scripts

Run the deterministic checks directly whenever you want to inspect state or wire CI:

```bash
# Verify that all installed harnesses match the repository manifest and pass steering-lint
node scripts/distribute.mjs --check

# Inside any software project, run the project's quality gate
node gate.mjs

# Run a deterministic acceptance-criteria check for an active feature plan (example using ~/.claude)
node ~/.claude/skills/riftspec-lifecycle/scripts/verify-plan.mjs _internal/plans/<slug>.criteria

# Audit modified tests in a commit range against the plan's "## Existing tests changed"
node ~/.claude/skills/riftspec-lifecycle/scripts/test-diff.mjs

# Run a deterministic dependency, license, secret, and code-pattern audit
timeout 300 node ~/.claude/skills/riftspec-engineering/scripts/audit.mjs

# Lint a Riftspec Blueprint directory or run an upstream change impact check
node ~/.claude/skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs docs/blueprints
node ~/.claude/skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs --impact vision-3.1 docs/blueprints
```

## Custom Policies & Team Governance

Add organization-specific RFCs, compliance policies, custom org skills, org MCP servers, isolated git worktrees, enforced feature scope, and human-in-the-loop PR approval **without forking the framework**.

### 1. Declaring Governing Policies in `AGENTS.md`

Never stuff multi-page RFCs or compliance handbooks into always-on Ring 1 guidance (`templates/AGENTS.md`). Instead, add a `## Governing Policies` section to the target project's root `AGENTS.md`:

```markdown
## Governing Policies

Compliance: required
- API contract rules: `docs/rfcs/rfc-014-api-versioning.md`
- Organization security & logging baseline: skill `acme-standards`
- Live compliance lookup: MCP `@acme-policy-mcp`
```

- **Stages 1–2 (`riftspec-architect` & `riftspec-planner`):** Read the listed policies up front and pin applicable clauses in the blueprint and plan before coding begins.
- **Stage 4 (`riftspec-compliance-reviewer`):** Runs blind in fresh context against `AGENTS.md`'s policy pointers and `git diff <base>..HEAD`, writing `_internal/plans/<slug>.compliance.md` with first line `PASS`, `FAIL`, or `ESCALATE` (citing exact `Policy/RFC §clause` and `file:line`).
- **Mechanical Close-Out Gate:** When `Compliance: required` is present in `AGENTS.md`, `verify-plan.mjs --require-review` automatically fails unless `_internal/plans/<slug>.compliance.md` exists and starts with `PASS` (or enforce manually with `--require-compliance`).
- **Fail-Closed on Missing MCPs:** If a mandatory org MCP or policy source is unavailable to `riftspec-compliance-reviewer`, it returns `ESCALATE` instead of passing silently.

### 2. Packaging Shared Org Policies as a Skill

To share RFCs and engineering standards across repositories without copying files into each repo:

1. Create a standalone skill directory (e.g., `acme-standards/`) with a `SKILL.md` frontmatter (`name: acme-standards`) and `references/*.md` chapters.
2. Place it in your harness's skills directory alongside Riftspec's skills (e.g., `~/.claude/skills/acme-standards/`, `~/.kiro/skills/acme-standards/`, `~/.pi/agent/skills/acme-standards/`).
3. Reference it by name in each repository's `AGENTS.md` under `## Governing Policies`.

`scripts/distribute.mjs` only manages `riftspec-*` prefixes and its fenced `<!-- RIFTSPEC:START --> ... <!-- RIFTSPEC:END -->` block—your custom org skills and any custom rules placed *above* the Riftspec block stay untouched across upgrades.

### 3. Attaching Org MCP Servers Without Forking (`extraTools`)

To grant `riftspec-compliance-reviewer` (or any specialist, or `"*"` for all specialists) access to an organization's MCP server so upgrades never wipe out your binding, add an `extraTools` map to `~/.agents/.riftspec-targets.json`:

```json
{
  "selected": ["kiro", "claude", "pi", "qwen"],
  "custom": [],
  "extraTools": {
    "riftspec-compliance-reviewer": ["@acme-policy-mcp"],
    "riftspec-security-reviewer": ["@acme-vuln-mcp"]
  }
}
```

Then run `node scripts/distribute.mjs --yes && node scripts/distribute.mjs --check`. `distribute.mjs` merges `extraTools` natively into each harness format (Kiro JSON, Claude/Pi/OpenCode frontmatter, Qwen YAML) and preserves them on every future upgrade.

### 4. Enforced Feature Scope, Isolated Worktrees & Human PR Gates

- **Enforced One-Feature Scope (`Scope:` + seam `Files:`):** Declare `Branch: feature/<slug>`, `Scope: src/billing/**, tests/billing.test.mjs`, and `Changelog:` in `_internal/plans/<slug>.md`. `verify-plan.mjs` verifies both `branch-sync` and `scope-sync` against the real git diff and working tree (allowing `CHANGELOG.md` unless `Changelog: none`).
- **Isolated Git Worktrees (`Worktrees: recommended | required | off` in `CONTRIBUTING.md`):** Defaults to `recommended` for Planned Work via `worktree.mjs create <slug>` (sibling `../<repo>-wt-<slug>` on `feature/<slug>` with symlinked `_internal/`) and `worktree.mjs clean <slug>` at close-out. Set `Worktrees: required` to make worktree isolation mandatory.
- **Human-in-the-Loop PR Merges (`Merge: local | pr-required` in `CONTRIBUTING.md`):** Defaults to `local` (solo squash-merge). Set `Merge: pr-required` so agents push `feature/<slug>`, open a PR with plan/review/compliance evidence, and stop for human merge approval.

## Core Documentation

- **[`skills/riftspec-lifecycle/references/vision.md`](skills/riftspec-lifecycle/references/vision.md)** — The problem statement, the 7 Core Assertions (`A1`–`A7`), and the Rings of Exposure.
- **[`skills/riftspec-lifecycle/references/structure.md`](skills/riftspec-lifecycle/references/structure.md)** — Anatomy of deployed harness layouts (and optional `~/.agents`), required project repository files (`AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `docs/blueprints/`, `gate.mjs`), `_internal/` working folder layout, and script reference table.
- **[`skills/riftspec-lifecycle/references/lifecycle.md`](skills/riftspec-lifecycle/references/lifecycle.md)** — Four-lane triage (`Spike`, `Small Work`, `Quick Change`, `Planned Work`), backlog grooming, and router into focused stage files: [`stage-1-discovery.md`](skills/riftspec-lifecycle/references/stage-1-discovery.md), [`stage-2-planning.md`](skills/riftspec-lifecycle/references/stage-2-planning.md), [`stage-3-implementation.md`](skills/riftspec-lifecycle/references/stage-3-implementation.md), [`stage-4-review.md`](skills/riftspec-lifecycle/references/stage-4-review.md), and [`stage-5-closeout.md`](skills/riftspec-lifecycle/references/stage-5-closeout.md).
- **[`skills/riftspec-lifecycle/references/roles-and-standing-rules.md`](skills/riftspec-lifecycle/references/roles-and-standing-rules.md)** — Specialist write scopes, the 7-Part Specialist Brief, universal standing rules, `CONFLICT` protocol, structured reply format (`D1/C1/A1/P1/N1`), context handoffs, research cache, and retrospective lesson promotion.
- **[`skills/riftspec-engineering/SKILL.md`](skills/riftspec-engineering/SKILL.md)** — Language-agnostic engineering craft (`E1–E7` invariants, 7 Core domains including repro-first debugging and 9-point security checklist + `audit.mjs`, plus 5 lazy-loaded System Archetypes).
- **[`skills/riftspec-lifecycle/assets/`](skills/riftspec-lifecycle/assets/)** & **[`skills/riftspec-lifecycle/references/`](skills/riftspec-lifecycle/references/)** — Starter templates (`AGENTS.template.md`, `CONTRIBUTING.template.md`, `README.template.md`, `gate.template.mjs`, `plan-template.md`, `handoff-template.md`, `discovery-round-template.md`, `ears-gwt.md`) and reference tables.

## Six Focused Skills

To avoid skill-routing degradation ([Assertion A5](skills/riftspec-lifecycle/references/vision.md#2-core-assertions-hard-won-lessons)), the framework consolidates into **4 core software-delivery skills** plus **2 standalone skills** (`6` skills total) — with `riftspec-blueprints` as the only standalone repository and `riftspec-interfaces`, `riftspec-engineering`, and `riftspec-lifecycle` living natively here:

1. **[`riftspec-blueprints`](skills/riftspec-blueprints/SKILL.md)** *(embedded + standalone repo)* — Extract intent from existing artifacts, author, lint, export, publish, and build from 3-layer Riftspec Blueprints (`Vision`, `Structure`, `Detail`).
2. **[`riftspec-interfaces`](skills/riftspec-interfaces/SKILL.md)** *(native)* — Self-contained 3-axis interface design skill covering universal human-interface principles (`I1–I7` + 7 Core domains + cold technical & outside-visitor review), 4 platform adapters (`web`, `mobile`, `desktop`, `cli`), and an overrideable **Web medium (`web`)** Axis 3 default (Tailwind v4 + DaisyUI v5 stack + Obsidian dark/light skin, with `--theme-css` 106-pair WCAG 2.1 AA + 1.4.11 verification).
3. **[`riftspec-engineering`](skills/riftspec-engineering/SKILL.md)** *(native)* — Language-agnostic engineering, debugging, and security craft: `E1–E7` root assertions, 5-tier conflict precedence, 7 Core domains (Architecture/Boundaries, Correctness/Concurrency, Data/Expand-Contract Migrations, Security + `audit.mjs`, Testing + Repro-First Bug Diagnosis, Performance/Resilience/Backpressure, Observability/Delivery), and 5 lazy-loaded System Archetypes (`APIs/Services`, `Workers/Pipelines`, `Libraries/SDKs`, `Cloud/Ops`, `AI Backends`).
4. **[`riftspec-lifecycle`](skills/riftspec-lifecycle/SKILL.md)** *(native)* — Process & governance spine: 3-ring progressive context, 5 triage lanes (`Spike`, `Small Work`, `Quick Change`, `Planned Work`, `Hotfix / Rollback`), stages 1–5 + release cutover checklist, worktrees, scope locks, vertical TDD, `verify-plan` / `test-diff` / `push`, and cold adversarial review.
5. **[`riftspec-optimization-loop`](skills/riftspec-optimization-loop/SKILL.md)** *(standalone framework skill)* — Measure-change-verify loop for tuning a single frozen metric (latency, friction, tokens, evals) toward a target at minimum cost.
6. **[`riftspec-teach`](skills/riftspec-teach/SKILL.md)** *(standalone framework skill)* — Long-term retention teaching workspace driven by primary sources and spaced retrieval practice.

### Engineering Coverage Tree (`skills/riftspec-engineering/`)

```text
Riftspec Engineering (Language-Agnostic Invariants, MIT)
├── 0. Entry & Precedence (SKILL.md · core/principles.md)
│   └── Root Assertions (E1–E7) · 5-Tier Precedence (Security/Integrity > Spec > Archetype > Stack > Core) · Anti-Patterns
├── Axis 1 — Universal Engineering Core (references/core/)
│   ├── 1. Architecture & Boundaries    EARS/GWT · Cohesive Seams · Monolith-First · Single State Owner · 3rd-Party Adapters · Hyrum's Law · ADRs
│   ├── 2. Correctness & Concurrency    Parse-at-Boundaries · Typed Errors · Idempotency Keys · 409 Optimistic Concurrency · Atomic Files · Timeouts/Cancel
│   ├── 3. Data & Evolution             Invariants First · Right Store · Parameterized SQL · Short Tx · Expand→Backfill→Switch→Contract Migrations
│   ├── 4. Security & Audit             Least Privilege · Tenant Isolation (IDOR) · 9-Point Security Checklist · audit.mjs (6 Checks, SPDX Allow-List)
│   ├── 5. Testing & Debugging          Real-Boundary Pyramid · Mutation Checks · 11-Step Repro-First Bug Diagnosis · Fast Deterministic Feedback Loops
│   ├── 6. Performance & Resilience     Bounded Queues/FDs/Caches · N+1 Prevention · Jittered Retries · Circuit Breakers · Backpressure (pairs w/ optimization-loop)
│   └── 7. Observability & Delivery     Structured JSON Logs + PII Redaction · RED/USE Metrics · SLOs · Liveness/Readiness · Graceful Drain · Rollouts
├── Axis 2 — System Archetype Adapters (references/archetypes/)
│   ├── APIs & Services                 Status Semantics · RFC 9457 Errors · Cursor Pagination · Idempotency · Rate Limits · HMAC Webhooks · Versioning
│   ├── Workers & Pipelines             At-Least-Once · Transactional Outbox · Visibility Timeouts · DLQs/Poison Pills · Checkpointing · Cron Locks
│   ├── Libraries & SDKs                Narrow Public Surface · Strict SemVer · Typed Errors · Zero/Minimal Runtime Deps · Consumer-Level Tests
│   ├── Cloud & Ops                     Source→Deploy IaC · Least-Privilege IAM · Runtime Vault Secrets · Immutable Artifacts · Blue-Green/Canary
│   └── AI & Agent Backends             Prompt-Injection Data Isolation · Deterministic Tool AuthZ · Output Schema Validation · Token/Cost Caps · Evals
└── Deterministic Scripts               scripts/audit.mjs (6-check supply-chain/secret gate) · scripts/riftspec-engineering-verify.mjs (0-orphan gate)
```

### Lifecycle Coverage Tree (`skills/riftspec-lifecycle/`)

```text
Riftspec Lifecycle (Agent Process, Governance & Verification Spine)
├── Philosophy & Structure              vision.md (A1–A7 Assertions, 3 Rings) · structure.md (Repo Anatomy, _internal/, Scripts) · 14 Starter Assets
├── Triage & Proportionality            lifecycle.md (Spike, Small Work, Quick Change, Planned Work, Hotfix/Rollback) · triage-labels.md · Backlog Hygiene
├── 5-Stage Planned Work Pipeline
│   ├── Stage 1 · Discovery             stage-1-discovery.md (EXTRACT, Guided-Tour Rounds, questions.md, Competing Approaches)
│   ├── Stage 2 · Planning              stage-2-planning.md (Systems Map, Pinned Decisions, Rejected Alternatives, Vertical Seams, .criteria)
│   ├── Stage 3 · Implementation        stage-3-implementation.md (worktree.mjs, Scope Lock, RED→GREEN Vertical TDD, Mutation Check, 2-Strike Halt)
│   ├── Stage 4 · Adversarial Review    stage-4-review.md (Blind Handoff, Pre-Build Red-Team, Stage A/B Fault-Injection, Security & Compliance, UNVERIFIED)
│   └── Stage 5 · Close-Out & Release   stage-5-closeout.md (Documenter, Merge: local | pr-required, Release Cutover Checklist, lessons.mjs export-solution)
├── Roles, Memory & Communication       roles-and-standing-rules.md (8 Specialist Scopes, CONFLICT, D1/C1/A1/P1/N1) · research-cache-format.md · writing-rewrites.md
└── Deterministic Scripts (12)          verify-plan.mjs · test-diff.mjs · worktree.mjs · hook-helper.mjs · steering-lint.mjs · progress.mjs · lessons.mjs · research-index.mjs · push.mjs · Kiro diagnostics (ctx, kiro-usage, usage-breakdown)
```

## Quality Gate & Testing

> [!NOTE]
> End users do not need to run `node gate.mjs` to install or use Riftspec—use `node scripts/distribute.mjs --check` to verify deployed harnesses. The checks below are for framework contributors or optional local verification of this repository.

1. **Deterministic contributor gate (optional for end users; mandatory before committing to this repo — free, offline, `0` LLM tokens):** Runs `steering-lint`, `links-check`, and all deterministic unit/integration tests in `tests/*.test.mjs`:

```bash
node gate.mjs
```

2. **On-demand contributor E2E suites (`tests/e2e/` — requires your own coding harness/model and consumes API tokens or local GPU time):** Never run automatically by `node gate.mjs` or CI. Stage fixtures for free (`0` tokens) into gitignored `_internal/e2e/` and follow the matching suite's `rubric.md` when changing prompts, skills, stages, or scripts (see [tests/e2e/README.md](tests/e2e/README.md) and [CONTRIBUTING.md#testing-before-a-pr](CONTRIBUTING.md#testing-before-a-pr)):

```bash
node tests/e2e/setup.mjs --list
node tests/e2e/setup.mjs --offline
```

## Contributing

Riftspec Agent Framework is a one-person Public Beta built across homelab projects and independent apps, with no published third-party benchmarks yet. Honest feedback, bug reports, and harness edge cases are welcome via [GitHub Issues](https://github.com/TylerJPresley/riftspec-agent-framework/issues). See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and verification checklist.

## License

MIT (see [LICENSE](LICENSE)).
