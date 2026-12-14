# Changelog

This changelog records releases of Riftspec Agent Framework. The `Version:` and `Embedded Riftspec Blueprints:` lines of `skills/riftspec-lifecycle/references/vision.md` are the single source of the framework version and the embedded `riftspec-blueprints` version, and the owner chooses release tags.

## 0.5.0

- Upgraded embedded `riftspec-blueprints` to `0.4.0` (single-plane guided-tour pacing with `questions.md`, plus `docs/lint.md` and `README.md` fixes).
- Added `_internal/backlog.md` as the groomed project queue for unscheduled work items (distinct from `docs/blueprints/questions.md`, `_internal/proposals/`, and `_internal/plans/`), updated `handoff-template.md` (`Queues:`) and `questionnaire-template.md` (offline external-stakeholder format), and replaced rigid per-layer question dumps / hard-3 caps with single-plane cognitive-load chat pacing across `templates/AGENTS.md`, `riftspec-architect.md`, `lifecycle.md`, `structure.md`, `roles-and-standing-rules.md`, `discovery-round-template.md`, and embedded `riftspec-blueprints`.
- Aligned `progress.mjs` (and `tests/progress.test.mjs`) with the harness-neutral `handoff-template.md` schema (`Decisions made`, `Decisions open`, `Artifacts` with `Queues:`), scoped `ctx.mjs` and the session-start hook accurately as Kiro CLI–only, clarified Hermes `delegate_task` capability tiering, and resolved documentation drift across `README.md`, `CONTRIBUTING.md`, `vision.md`, `structure.md`, `lifecycle.md`, and `roles-and-standing-rules.md`.

## 0.4.0

- Upgraded embedded `riftspec-blueprints` to `0.3.0` (renaming Layer 1 Topic 2 from `Target audience` to `Actors and outsiders`).
- Folded `docs/custom-policies.md` into `README.md` (`## Custom Policies & Team Governance`) and removed the orphan `docs/` directory.

## 0.3.1

- Added `Spike` exploration lane (`spike/*` push guard in `push.mjs` plus triage/lifecycle guidance), non-blocking `INFO blueprint-drift` nudge and advisory `--check` `WARN criteria-strength` lint in `verify-plan.mjs`, and synced embedded `riftspec-blueprints` to `0.2.1` (including append-only external citation guidance).

## 0.3.0

- Upgraded embedded `riftspec-blueprints` skill to `0.2.0` (`export` single-file concat subcommand + prose-first `PUBLISH` workflow, `riftspec-blueprints-publish-inventory.mjs`, and `riftspec-blueprints-publish-lint.mjs`).
- Wired Riftspec Blueprints `export` and `publish` workflows into Ring 1 Mandatory Read Gates (`templates/AGENTS.md`), `riftspec-documenter` across all harnesses, and `README.md`.

## 0.2.0

- Added enforced plan scope-diff checks (`Scope:` and seam `Files:`) and opt-in compliance verdict checks (`Compliance: required`) in `verify-plan.mjs`.
- Added optional `riftspec-compliance-reviewer` specialist (8th specialist, compiled across `kiro`, `pi`, `claude`, `qwen`, `opencode`), upgrade-safe `extraTools` MCP preservation in `scripts/distribute.mjs`, isolated sibling git worktree guidance (`../<repo>-wt-<slug>`), human-in-the-loop PR merge mode (`Merge: pr-required`), and `docs/custom-policies.md`.

## 0.1.0

Initial public beta release of Riftspec Agent Framework.

- 3-ring progressive context (single Ring 1 source `templates/AGENTS.md`, and 6 consolidated `riftspec-*` skills).
- 5-stage development lifecycle with 7 specialist subagents compiled per harness (`kiro`, `pi`, `claude`, `qwen`, `opencode`).
- Zero-dependency verification scripts, repository quality gate (`gate.mjs`), and interactive multi-harness distributor (`scripts/distribute.mjs`).
- Embedded Riftspec Blueprints `0.1.0` (`skills/riftspec-blueprints/`).
