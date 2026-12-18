---
name: riftspec-lifecycle
description: "Process and governance spine for project work — bootstrap project files (AGENTS.md, CONTRIBUTING.md, gate.mjs), triage lanes, run discovery rounds, author plans with pinned decisions and runnable criteria, gate test-first builds, run independent reviews, and manage session handoffs or retrospectives. Pair with riftspec-engineering for backend/debugging/security craft and riftspec-interfaces for human-facing UI or CLI craft."
license: "MIT"
compatibility: "Plain Markdown; lifecycle scripts in scripts/ need Node.js 20+"
---

# Project Lifecycle & Development Framework

Intent: route every project setup, discovery, planning, implementation, verification, git close-out, and session handoff task directly to its authoritative procedure, template, and deterministic script inside this self-contained skill (`skills/riftspec-lifecycle/`).

## Mandatory Routing Table
Load only the document and section required for the active stage (paths are relative to this skill directory, e.g. `~/.agents/skills/riftspec-lifecycle/`):

| Stage / Task | Mandatory Read Gate | Script / Template |
|--------------|---------------------|-------------------|
| **Framework philosophy & assertions (`A1`–`A7`)** | Read `references/vision.md` | N/A |
| **Project bootstrap / missing `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `gate.mjs`, or `_internal/`** | Read `references/structure.md` (Sections 2–4) | Starters in `assets/` (`AGENTS.template.md`, `CONTRIBUTING.template.md`, `README.template.md`, `gate.template.mjs`) |
| **Triage & Situational Orchestration (`Spike`, `Small Work`, `Quick Change`, `Planned Work`)** | Read `references/lifecycle.md` | Labels in `references/triage-labels.md` |
| **Stage 1: Discovery (`riftspec-architect`, or `riftspec-director` without blueprints)** | Read `references/stage-1-discovery.md` | `assets/discovery-round-template.md` & `assets/questionnaire-template.md` |
| **Stage 2: Planning (`riftspec-planner` — `_internal/plans/<slug>.md` & `.criteria`)** | Read `references/stage-2-planning.md`, `docs/solutions/` (if present), any `## Governing Policies`, and matching sections in `../riftspec-engineering/SKILL.md` | `assets/plan-template.md` & `assets/ears-gwt.md`; `node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs --check <criteria-file>` |
| **Stage 3: Implementation (`riftspec-implementer` — Test-First Build & Seam Commits)** | Read `references/stage-3-implementation.md`; honor `Worktrees:` | `scripts/worktree.mjs create <slug>`, `node gate.mjs`, `scripts/verify-plan.mjs --seam <id> <criteria-file>` |
| **Stage 4: Review (`riftspec-reviewer`, `riftspec-security-reviewer`, optional `riftspec-compliance-reviewer`)** | Read `references/stage-4-review.md` | `scripts/verify-plan.mjs --require-review <criteria-file>` (auto-runs `scripts/test-diff.mjs --plan`); write `<slug>.review.md` (`Reviewed Commit:` + `### Evidence Quality`) |
| **Stage 5: Documentation (`riftspec-documenter`) & Feature Close-Out (`Merge: local \| pr-required`)** | Read `references/stage-5-closeout.md` | `scripts/worktree.mjs clean <slug>`, `scripts/push.mjs --dry-run`, `scripts/lessons.mjs export-solution` |
| **Multi-Agent Delegation, Handoffs, Guard Hooks, Research Cache & Retro** | Read `references/roles-and-standing-rules.md` | `scripts/progress.mjs`, `scripts/hook-helper.mjs`, `scripts/research-index.mjs`, `scripts/lessons.mjs`; optional Kiro CLI diagnostics: `scripts/ctx.mjs`, `scripts/kiro-usage.mjs`, `scripts/usage-breakdown.mjs` |
| **Tightening steering or skill prose** | Read `references/writing-rewrites.md` | `scripts/steering-lint.mjs` |
