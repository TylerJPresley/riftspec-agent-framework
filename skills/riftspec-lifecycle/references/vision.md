# Vision: Riftspec Agent Framework

Version: 0.7.0
Embedded Riftspec Blueprints: 0.6.0
Embedded Riftspec Webkit: 1.0.0

Intent: provide one portable, harness-agnostic development and project-handling framework that governs every coding agent through progressive disclosure, disk artifacts, and mechanical verification.
Applies: every harness, agent, skill, steering rule, and project workflow managed by Riftspec Agent Framework.

## 1. The Need

Riftspec exists to solve two problems that appear across both local and cloud AI coding workflows:
1. **Closing the harness gap for local models:** Commercial cloud harnesses (Claude Code, Kiro, Codex, Gemini CLI) rely on heavy internal system prompts for tool batching, scope control, and concise formatting. Lighter open harnesses (`pi.dev`, `qwen-code`, `opencode`, `hermes`) driving local or self-hosted models lack that baseline craft and quickly produce unreadable walls of text, scope inflation, or unverified edits unless the framework supplies that foundational guidance and native per-app subagent tool schemas.
2. **Stopping plan drift and self-grading bias (even on frontier cloud models):** Even top cloud harnesses deviate from plans over multi-step sessions, silently guessing missing requirements, weakening failing tests to get green, and overwhelming the human with verbose self-congratulatory summaries. Riftspec introduces living 3-layer specifications (`riftspec-blueprints`), deterministic script gates (`verify-plan.mjs`, `test-diff.mjs`, `gate.mjs`), and independent fresh-context judging (`riftspec-reviewer`, `riftspec-security-reviewer`, and optional `riftspec-compliance-reviewer`) so work is verified against evidence before the user ever sees a report.

Modern software work spans multiple AI harnesses (Kiro, Claude Code, Codex, Gemini CLI, Qwen Code, OpenCode, Pi, Hermes). Each harness has its own configuration folder, context limits, and tool conventions. Maintaining separate prompts, steering rules, and workflows per harness creates rule drift, bloats always-on context windows, and loses hard-won lessons whenever a session resets or switches tools.

`templates/AGENTS.md` (distributed natively via `scripts/distribute.mjs`) is the single source of truth for always-on Ring 1 guidance. Every harness loads it either as `steering/riftspec.md` (Kiro) or as a managed `<!-- RIFTSPEC:START --> ... <!-- RIFTSPEC:END -->` block in its root instruction file (`AGENTS.md`, `CLAUDE.md`, `QWEN.md`, `GEMINI.md`, `SOUL.md`), paired with per-app specialist subagents (`agents/<app>/`) and self-contained skills (`skills/riftspec-*/`).

## 2. Core Assertions (Hard-Won Lessons)

These assertions encode the lessons learned from running coding agents across multiple sessions and harnesses on real projects. Every document, steering file, agent role, and skill in this framework is built on them:

- **A1. Attention dilution kills bloated always-on Ring 1 sets (~5k token budget).** When always-on context bloats with long procedures, models start selectively dropping constraints. Always-on guidance stays strictly to non-negotiable invariants plus Mandatory Read Gates; all "how-to" procedures live on demand in `skills/*/references/`.
- **A2. Artifact engineering beats prompt engineering.** Stateless agents drift when instructions and state live only in chat history or abstract prompt rules. Continuity lives in concrete markdown artifacts on disk (`docs/blueprints/`, `_internal/plans/<slug>.md`, `_internal/handoff.md`, `_internal/backlog.md`, `_internal/decisions.md`, `_internal/research/`) as state checkpoints so any agent or harness can pick up mid-flight with zero prior chat context.
- **A3. Specs that drift are worse than no specs.** A stale spec actively misleads agents and creates false confidence. Updating the blueprint (`riftspec-blueprints`) is wired directly into the build/verify loop with deterministic lint and impact checks (`riftspec-blueprints-lint.mjs --impact`). What looks like an agent coding error is almost always an unpinned spec gap; code divergence from the blueprint is a broken build.
- **A4. Green tests do not equal sound architecture.** An agent will happily pass unit tests with convoluted, unmaintainable code. Therefore, the builder never verifies its own work: an independent Reviewer (in fresh context) audits the diff against the plan and blueprint, verifies that existing test contracts were not weakened (`test-diff.mjs`), and rejects any generated structure that does not trace to an explicit decision.
- **A5. Skill routing degrades when descriptions overlap.** Because harnesses only load a skill's `name` and `description` at startup, having dozens of fine-grained, overlapping skills causes models to pick the wrong skill or skip activation entirely. Related playbooks are consolidated into 7 high-signal skill entry points with distinct triggers, each routing to specific chapters in `skills/*/references/`.
- **A6. Models treat passive links as optional suggestions (Use Mandatory Read Gates).** Models routinely skip `"see references/foo.md"` when they assume they can guess the procedure. Every pointer from `templates/AGENTS.md` or `agents/` into `skills/*/references/` is written as a **Mandatory Read Gate**: an explicit trigger condition, a mandatory `read_file` of the exact reference path before acting, and a required output artifact shape that a verification script (`verify-plan.mjs`, `steering-lint.mjs`, `gate.mjs`) or Reviewer rejects if faked.
- **A7. Deterministic scripts check; models decide and design.** Anything countable, repeatable, or mechanically checkable (linting, test diffs, acceptance criteria execution, dependency/secret audits, safe git pushes) is executed by a deterministic script (each harness's deployed `skills/riftspec-lifecycle/scripts/` or project `gate.mjs`). Model tokens are reserved for judgment, architecture, and implementation.

## 3. Rings of Exposure

Guidance is organized into three concentric rings of exposure so agents pay only for the context a task requires:

| Ring | Layer in Framework | Context Exposure | Purpose |
|------|--------------------|------------------|---------|
| **Ring 1: Always-On Posture** | `templates/AGENTS.md` → `steering/riftspec.md` or root `AGENTS.md` / `CLAUDE.md` / `QWEN.md` / `GEMINI.md` / `SOUL.md` | **100% (Every turn)** | Ultra-terse behavioral invariants, communication format, safety limits, and Mandatory Read Gates pointing to Ring 2 and Ring 3. |
| **Ring 2: Triggered Entry Points** | `agents/prompts/*.md` (compiled into `agents/<app>/`) & `skills/*/SKILL.md` | **Metadata always; body on demand** | Role boundaries (`agents/`) and self-contained task routers (`skills/`) that activate when a capability is needed and load the required Ring 3 documents. |
| **Ring 3: Self-Contained Skill Docs & Scripts** | `skills/*/references/`, `skills/*/assets/`, `skills/*/scripts/*.mjs` | **0% until read or executed** | The authoritative methodology, lifecycle procedures, artifact schemas, starter templates, and deterministic verification scripts bundled inside each owning skill. |

## 4. How Harnesses Consume the Rings

- **Kiro (`~/.kiro`):** Loads `steering/riftspec.md` (deployed from `templates/AGENTS.md`) as Ring 1, compiled `agents/riftspec-*.json`, `skills/riftspec-*/`, `hooks/riftspec-handoff-start.json`, and `hooks/riftspec-guard-pretool.json` as Ring 2, and follows Mandatory Read Gates into `~/.kiro/skills/riftspec-*/{references,assets,scripts}`.
- **Native subagent harnesses — Pi (`~/.pi/agent`), Claude Code (`~/.claude`), Qwen Code (`~/.qwen`), and OpenCode (`~/.config/opencode`):** Load a non-destructive `<!-- RIFTSPEC:START --> ... <!-- RIFTSPEC:END -->` block appended to their native root file (`AGENTS.md`, `CLAUDE.md`, or `QWEN.md`) as Ring 1, discover their deployed `agents/riftspec-*.md` and `skills/riftspec-*/` as Ring 2, and load `references/`, `assets/`, and `scripts/` directly from their own deployed `skills/riftspec-*/` directory as Ring 3.
- **Root block + skills harnesses — Hermes (`~/.hermes`), Gemini CLI (`~/.gemini`), and Codex (`~/.codex`):** Load the managed `<!-- RIFTSPEC:START --> ... <!-- RIFTSPEC:END -->` block in their native root file (`SOUL.md`, `GEMINI.md`, or `AGENTS.md`) as Ring 1 plus all 7 self-contained skills (`config/skills/riftspec-*/` for Gemini CLI, `skills/riftspec-*/` for Codex and Hermes). Within this tier, Hermes provides generic delegation (`delegate_task`) and still runs fresh-context review by passing the Mandatory Read Gate path in the brief; single-agent harnesses with no subagent tool (`codex`, `gemini` CLI) run the deterministic Stage 4 scripts and report `UNVERIFIED: no subagent tool for fresh-context review` rather than faking a blind review.
- **Custom or Project Directories (`--add <dir>[:<layout>]`):** Deploy the self-contained skills, agents (where supported by the layout), and managed `AGENTS.md` block directly into any custom app or project folder.

## 5. Companion Framework Documents

- [`skills/riftspec-lifecycle/references/structure.md`](structure.md) — Directory layout of deployed harness stores (and optional `~/.agents`), standard anatomy of any project repository (`AGENTS.md`, `CONTRIBUTING.md`, `docs/blueprints/`, `_internal/`), and harness mounting rules.
- [`skills/riftspec-lifecycle/references/lifecycle.md`](lifecycle.md) — The single development loop: Triage (Spike / Small / Quick Change / Planned) → Discovery → Planning → Implementation → Review → Documentation (sharded into `stage-1-discovery.md` through `stage-5-closeout.md`).
- [`skills/riftspec-lifecycle/references/roles-and-standing-rules.md`](roles-and-standing-rules.md) — The Director + Specialist delegation model, strict write scopes, shared standing rules, CONFLICT protocol, and structured reply formats.
