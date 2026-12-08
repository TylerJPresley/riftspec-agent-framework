# Changelog

This changelog records releases of Riftspec Agent Framework. The `Version:` and `Embedded Riftspec Blueprints:` lines of `skills/riftspec-lifecycle/references/vision.md` are the single source of the framework version and the embedded `riftspec-blueprints` version, and the owner chooses release tags.

## 0.2.0

- Added enforced plan scope-diff checks (`Scope:` and seam `Files:`) and opt-in compliance verdict checks (`Compliance: required`) in `verify-plan.mjs`.
- Added optional `riftspec-compliance-reviewer` specialist (8th specialist, compiled across `kiro`, `pi`, `claude`, `qwen`, `opencode`), upgrade-safe `extraTools` MCP preservation in `scripts/distribute.mjs`, isolated sibling git worktree guidance (`../<repo>-wt-<slug>`), human-in-the-loop PR merge mode (`Merge: pr-required`), and `docs/custom-policies.md`.

## 0.1.0

Initial public beta release of Riftspec Agent Framework.

- 3-ring progressive context (single Ring 1 source `templates/AGENTS.md`, and 6 consolidated `riftspec-*` skills).
- 5-stage development lifecycle with 7 specialist subagents compiled per harness (`kiro`, `pi`, `claude`, `qwen`, `opencode`).
- Zero-dependency verification scripts, repository quality gate (`gate.mjs`), and interactive multi-harness distributor (`scripts/distribute.mjs`).
- Embedded Riftspec Blueprints `0.1.0` (`skills/riftspec-blueprints/`).
