---
name: riftspec-lifecycle
description: "Triage, plan, build test-first, and review project work — bootstrap project files (AGENTS.md, CONTRIBUTING.md, gate.mjs), run discovery rounds, plan features with pinned decisions and runnable criteria, execute test-first builds, run independent verification, and manage session handoffs or retrospectives."
---

# Project Lifecycle & Development Framework

Intent: route every project setup, discovery, planning, implementation, verification, git close-out, and session handoff task directly to its authoritative procedure, template, and deterministic script inside this self-contained skill (`skills/riftspec-lifecycle/`).

## Mandatory Routing Table
Load only the document and section required for the active stage (paths are relative to this skill directory, e.g. `~/.agents/skills/riftspec-lifecycle/`):

| Stage / Task | Mandatory Read Gate | Script / Template |
|--------------|---------------------|-------------------|
| **Framework philosophy & assertions (`A1`–`A7`)** | Read `references/vision.md` | N/A |
| **Project bootstrap / missing `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `gate.mjs`, or `_internal/`** | Read `references/structure.md` (Sections 2–4) | Starters in `assets/` (`AGENTS.template.md`, `CONTRIBUTING.template.md`, `README.template.md`, `gate.template.mjs`) |
| **Triage & Situational Orchestration (Small vs. Planned work)** | Read `references/lifecycle.md` (Section 1) | Labels in `references/triage-labels.md` |
| **Stage 1: Discovery (`riftspec-architect` — filling blueprint blanks)** | Read `references/lifecycle.md` (Section 2) | `assets/discovery-round-template.md` & `assets/questionnaire-template.md` |
| **Stage 2: Planning (`riftspec-planner` — `_internal/plans/<slug>.md` & `.criteria`)** | Read `references/lifecycle.md` (Section 3), any `## Governing Policies` in `AGENTS.md`, and the matching domain section in `references/engineering-craft.md` | `assets/plan-template.md` (`Branch:`, `Scope:`, `Changelog:`) & `assets/ears-gwt.md`; check with `node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs --check <criteria-file>` |
| **Stage 3: Implementation (`riftspec-implementer` — Test-First Build & Seam Commits)** | Read `references/lifecycle.md` (Section 4); honor `Worktrees:` (`../<repo>-wt-<slug>`) | `node gate.mjs` & `node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs <criteria-file>` |
| **Stage 4: Review (`riftspec-reviewer` & optional `riftspec-compliance-reviewer`)** | Read `references/lifecycle.md` (Section 5) | `node ~/.agents/skills/riftspec-lifecycle/scripts/test-diff.mjs`; write `_internal/plans/<slug>.review.md` (and `<slug>.compliance.md` when `AGENTS.md` declares `## Governing Policies`) |
| **Stage 5: Documentation (`riftspec-documenter`) & Feature Close-Out (`Merge: local \| pr-required`)** | Read `references/lifecycle.md` (Section 6) | `node ~/.agents/skills/riftspec-lifecycle/scripts/push.mjs --dry-run` |
| **Multi-Agent Delegation, Briefing, Handoffs, Research Cache & Retro** | Read `references/roles-and-standing-rules.md` | `scripts/progress.mjs`, `scripts/ctx.mjs`, `scripts/research-index.mjs`, `scripts/lessons.mjs` |
