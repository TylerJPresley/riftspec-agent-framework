# Riftspec Agent Framework

Harness-agnostic framework for AI coding agents—3-ring progressive context, living blueprints, specialist subagents, and deterministic verification gates.

**The Why:** Give every coding harness—especially lighter harnesses driving local models (`pi.dev`, `qwen-code`, `opencode`, `hermes`) as well as cloud harnesses (`kiro`, `claude`, `codex`, `gemini`)—frontier-grade execution and anti-wall-of-text communication guidance, paired with independent fresh-context judging and deterministic script gates so models stay strictly on plan instead of dumping unverified walls of text on the human.

Overview for people: [README.md](README.md).

## Commands

- Gate (lint + link check + all unit tests): `node gate.mjs`
- Test (all): `node --test tests/*.test.mjs`
- Test (single): `node --test tests/<name>.test.mjs`
- E2E suites (list / stage offline fixtures into `_internal/e2e/`): `node tests/e2e/setup.mjs --list` · `node tests/e2e/setup.mjs --offline`
- Steering & skill lint: `node skills/riftspec-lifecycle/scripts/steering-lint.mjs --steering-dir templates --skills-dir skills`
- Distribute (interactive checklist): `node scripts/distribute.mjs`
- Distribute (non-interactive / saved targets): `node scripts/distribute.mjs --yes`
- Distribute (verify deployed targets): `node scripts/distribute.mjs --check`
- Sync per-app subagent folders (`agents/{kiro,pi,claude,qwen,opencode}`): `node scripts/sync-agents.mjs`
- Sync embedded `riftspec-blueprints`: `node scripts/sync-skill.mjs ../riftspec-blueprints/skills/riftspec-blueprints --target ./skills`
- Sync embedded `riftspec-webkit`: `node scripts/sync-skill.mjs ../riftspec-webkit/skills/riftspec-webkit --target ./skills`

Pre-flight: run `node gate.mjs` before every commit, and `node scripts/distribute.mjs --check` after distributing.

## Stack

Node.js 20+ (Node.js 22+ recommended for embedded `riftspec-blueprints` scripts; ES modules `.mjs`, zero external `npm` dependencies, built-in `node:test` runner) and Markdown (`.md`).

## Map

- `templates/AGENTS.md` — Single Ring 1 always-on source of truth, distributed as `steering/riftspec.md` for Kiro and as `<!-- RIFTSPEC:START --> ... <!-- RIFTSPEC:END -->` blocks in `AGENTS.md`, `CLAUDE.md`, `QWEN.md`, `GEMINI.md`, and `SOUL.md`.
- `agents/prompts/` — Canonical Ring 2 specialist subagent prompt sources (`riftspec-*.md`), compiled by `scripts/sync-agents.mjs` into per-app directories: `agents/kiro/` (`riftspec-*.json`), `agents/pi/` (`riftspec-*.md`), `agents/claude/` (`riftspec-*.md`), `agents/qwen/` (`riftspec-*.md`), and `agents/opencode/` (`riftspec-*.md`).
- `skills/` — Self-contained Ring 2 & Ring 3 skills (`riftspec-blueprints`, `riftspec-webkit`, `riftspec-lifecycle`, `riftspec-security-audit`, `riftspec-diagnosing-bugs`, `riftspec-optimization-loop`, `riftspec-teach`), each holding its own `SKILL.md`, `references/`, `assets/`, and runtime `scripts/`.
- `hooks/` — Session & PreToolUse hooks (`riftspec-handoff-start.json`, `riftspec-guard-pretool.json`).
- `scripts/` — Repository maintainer tools (`distribute.mjs`, `sync-agents.mjs`, `sync-skill.mjs`, `version-check.mjs`, `links-check.mjs`).
- `tests/` — Repository unit test suite (`*.test.mjs`) and public contributor E2E suites (`tests/e2e/` — `setup.mjs`, rubrics, and sanitized interview fixtures; never distributed to target harnesses).

## Conventions

- All runtime and maintainer scripts use zero-dependency Node.js ES modules (`.mjs`) and array-based `execFileSync`/`spawnSync` without a shell.
- Every test in `tests/*.test.mjs` creates temporary fixtures inside `os.tmpdir()` and cleans them up on exit (`gate.mjs` fails if any test leaves a temp entry behind).
- `skills/riftspec-lifecycle/references/vision.md` is the single source of truth for the framework `Version:`, `Embedded Riftspec Blueprints:`, and `Embedded Riftspec Webkit:` versions, verified mechanically by `scripts/version-check.mjs`.

## Boundaries

- Always: run `node gate.mjs` before committing; keep runtime scripts inside their owning `skills/riftspec-*/scripts/` folder and unit tests inside `tests/`.
- Ask first: changing `AGENTS.md`, `templates/AGENTS.md`, `agents/prompts/*.md`, or loosening `gate.mjs`.
- Never: commit secrets, personal paths (`/home/...`, `file:///...`), or `_internal/` working files; never add external `npm` runtime dependencies; never edit `skills/riftspec-blueprints/` or `skills/riftspec-webkit/` directly without syncing from their upstream repositories.

## PR review guidelines

- Flag: failing or missing `node gate.mjs` checks, changed or weakened test assertions in `tests/*.test.mjs`, external dependencies, secrets or personal paths, out-of-scope changes, or version mismatches across `vision.md`, `package.json`, `CHANGELOG.md`, and `README.md`.
- Ignore: generated `.riftspec-manifest.json` timestamps in deployed local harnesses.

Licenses allowed: MIT

Git, changelog, dependencies and review rules: [CONTRIBUTING.md](CONTRIBUTING.md).
