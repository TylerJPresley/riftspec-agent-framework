# Changelog

This changelog records releases of Riftspec Agent Framework. The `Version:` and `Embedded Riftspec Blueprints:` lines of `skills/riftspec-lifecycle/references/vision.md` are the single source of the framework version and its embedded `riftspec-blueprints` version, and the owner chooses release tags.

## 0.8.2

- **Bi-Directional 4-Harness Parity E2E Suite (`tests/e2e/harness-parity/`, `tests/e2e/setup.mjs`, `tests/harness-parity-score.test.mjs`):**
  - Added offline contributor E2E Suite #10 (`harness-parity`, bringing the repo to `10` public E2E suites / `9` offline and `297` unit tests) staging isolated Track A (Cold Forward Build from 6 QuickBay Light-Only Cool Grey & Moss blueprints) and Track B (Blind Reverse `EXTRACT` on a sanitized 8-file codebase with withheld ground truth) workspaces for `agy`, `kiro`, `codex`, and `qwen`.
  - Added zero-dependency `tests/e2e/harness-parity/score.mjs` scoring required files, JS syntax, regex-safe static XSS/CDN/personal-path hygiene, light-mode WCAG contrast + luminance checks, self-gate execution, headless Firefox WebDriver BiDi reflow across `320/768/1280/1440px`, `extract-lint.mjs`, and canonical `fs.realpathSync` on-disk `file:line` citation verification.
- **Single-Mode Axis 3 Theme Verification & Web Overflow Discipline (`skills/riftspec-interfaces/`):**
  - Added `--mode <dual|light|dark>` (default `dual`) to `skills/riftspec-interfaces/scripts/riftspec-interfaces-verify.mjs` so single-mode custom Web Axis 3 brand themes verify all `28` DaisyUI v5 tokens, `:root` no-JS fallback, and `53/53` WCAG 2.1 AA + 1.4.11 contrast pairs without forcing a dual-mode toggle (preserving `106/106` dual-mode default).
  - Hardened `skills/riftspec-interfaces/references/mediums/web.md` to require `min-width: 0` / `min-inline-size: 0` on every flex and grid ancestor down to horizontal scroll wrappers plus live headless browser `scrollWidth <= innerWidth` checks at `320px`, `768px`, `1280px`, and `1440px`.

## 0.8.1

- **CLI Onboarding & Distribution (`scripts/distribute.mjs`, `tests/distribute.test.mjs`, `README.md`):**
  - Added early non-mutating `--help`/`-h`, `--version`/`-v`, and `--uninstall` flags (preventing non-TTY `--help` runs from writing to disk).
  - Made `--dry-run` strictly non-interactive and enabled automatic first-run detection across all `7` built-in harnesses (`kiro`, `pi` including `~/.pi`, `claude`, `qwen`, `gemini`, `codex`, `opencode`) while keeping `agents-global` opt-in.
  - Added post-install next-step starter prompts, brought a 2-command `## Quickstart` to the top of `README.md`, aligned `5 triage lanes` copy, and added 4 `os.tmpdir()` onboarding unit tests (`284` total unit tests).
- **Interface Craft & Visual Discipline (`skills/riftspec-interfaces/`, `skills/riftspec-lifecycle/`):**
  - Upgraded `obsidian-light` to a crisp `#ffffff` canvas + `#f1f5f9` cool-slate cards + alternating white/grey section rhythm + `#e5f1fc` glacier-sky `.ui-action-band` (`106/106` WCAG 2.1 AA + 1.4.11 verified pairs).
  - Codified bold hero stages with matched surface/component polarity, content-rail-anchored ultrawide hero media, section transitions beyond font size, compact desktop vs. `44px` touch controls, optical `line-height: 1` centering on monospace pills/badges, boundary-aware seam spacing, desktop CTA row wrapping (`1024px–1440px`), direct conversion-target checks on `Persuade` pages, and local-preview-before-push discipline for follow-up visual iterations.

## 0.8.0

- Consolidated the framework around **4 core delivery skills + 2 standalone skills (`6` skills total)** (`riftspec-blueprints` embedded + standalone repo; native `riftspec-interfaces`, `riftspec-engineering`, `riftspec-lifecycle`, plus standalone `riftspec-optimization-loop` and `riftspec-teach`):
  - Added native **`riftspec-engineering`** covering language-agnostic invariants (`E1–E7`), 5-tier conflict precedence, 7 Core domains (Architecture/Boundaries, Correctness/Concurrency, Data/Expand-Contract Migrations, Security + `audit.mjs`, Testing + Repro-First Bug Diagnosis, Performance/Resilience, Observability/Delivery), 5 lazy-loaded System Archetypes, fail-closed `riftspec-engineering-verify.mjs`, and `tests/engineering.test.mjs`.
  - Replaced `riftspec-webkit` with native **`riftspec-interfaces`**: self-contained 3-axis MIT interface skill (Axis 1 universal 7-domain core + Pass A/Pass B review, Axis 2 `web`/`mobile`/`desktop`/`cli` adapters, Axis 3 `Web Medium (web)` overrideable Tailwind v4 + DaisyUI v5 + Obsidian default with `--theme-css` verification across 106 WCAG 2.1 AA + 1.4.11 contrast pairs, zero external pulls) and `tests/interfaces.test.mjs`.
  - Retired overlapping micro-skills `riftspec-diagnosing-bugs`, `riftspec-security-audit`, and `skills/riftspec-lifecycle/references/engineering-craft.md` (consolidated into `riftspec-engineering`), added Emergency Hotfix / Production Rollback fast-track and Release Cutover Checklist to `riftspec-lifecycle`, and dropped `hermes` from supported harnesses (`7` harnesses).
  - Added offline E2E suite #9 (`interfaces-craft` — planted custom Web Axis 3 WCAG/no-JS fallback + HTML accessibility defects caught by `riftspec-interfaces-verify.mjs --theme-css` and cold Pass A/B review), paired `riftspec-implementer`/`riftspec-reviewer` with `riftspec-interfaces`, standardized frontmatter across all 6 skills, and hardened skill verifiers against empty descriptions and body YAML version leaks (`280` unit tests).

## 0.7.0

- Upgraded embedded `riftspec-blueprints` to `0.6.0` (`EXTRACT` workflow: deterministic `riftspec-blueprints-extract-inventory.mjs` and `riftspec-blueprints-extract-lint.mjs` across 17 checks, core extraction guide, 4 lazy source playbooks for `docs`/`codebase`/`infra`/`conversations`, and Intent Extraction Brief template) and added thin Stage 1 integration across `templates/AGENTS.md` (Mandatory Read Gates Row 2), `agents/prompts/riftspec-architect.md` (plus synced per-app agents, preserving `exclude_extensions: pi-web-access`), `stage-1-discovery.md`, `roles-and-standing-rules.md`, and `README.md`.
- Fixed linked-worktree root resolution in `verify-plan.mjs` (`resolveActiveRepoDir` checks `.git` before `_internal` so symlinked `_internal/` worktrees resolve against the active worktree rather than the primary checkout, with a linked-worktree regression test in `tests/verify-plan.test.mjs`).
- Added public contributor E2E suites (`tests/e2e/README.md`, `tests/e2e/setup.mjs`, 8 portable rubrics including `security-compliance` and `quick-change-closeout`, and `tests/e2e-setup.test.mjs`) with explicit `0`-token deterministic gate vs. user-model E2E token-cost disclosures across `README.md`, `CONTRIBUTING.md`, and `AGENTS.md`.
- Added zero-dependency Markdown link and GitHub heading anchor checking (`scripts/links-check.mjs`) wired fail-closed into `gate.mjs`, and expanded deterministic test coverage for `distribute.mjs` (`opencode`, `codex`, `agents-global`, `--dry-run`, Kiro hook path rewrites), `hooks/riftspec-handoff-start.json`, and `skills/riftspec-lifecycle/assets/gate.template.mjs`.

## 0.6.0

- Upgraded embedded `riftspec-blueprints` to `0.5.0` (native Layer 3 default separation, `### Verified Baseline`, 2–3 competing approaches, delegated routine defaults, `questions.md` row tags and `changed` definitions, and Agent Framework `BUILD` harmony).
- Added proportionality and ~31% Ring 1 / ~75% per-stage Ring 3 context reduction across `templates/AGENTS.md`, `agents/prompts/riftspec-*.md`, `skills/riftspec-lifecycle/references/`, and `README.md`:
  - Added the **`Quick Change`** middle lane (`3–6` code/test files or `<= 2` modified test assertions for an explicit bugfix/refactor, zero new architecture/blueprint/rule/limit/permission/public-API/dependency changes) with a lightweight 3-step loop (5-line inline scope, vertical `RED → GREEN` + `gate.mjs` + `test-diff.mjs`, and fresh-context `riftspec-reviewer` diff check).
  - Compressed Ring 1 always-on guidance (`templates/AGENTS.md`) from `19,989` bytes (`~4,997` tokens) down to `13,728` bytes (`~3,432` tokens), enforced a hard `5,000`-token ceiling in `steering-lint.mjs` (`--max-tokens`), and added explicit zero-filler section omission so optional blocks and work-report headers are never padded on mid-interview Q&A turns.
  - Sharded `skills/riftspec-lifecycle/references/lifecycle.md` (`28.7 KB`) into a lean triage overview & stage router plus five focused stage references (`stage-1-discovery.md`, `stage-2-planning.md`, `stage-3-implementation.md`, `stage-4-review.md`, `stage-5-closeout.md`) and pointed every `agents/prompts/riftspec-*.md` Mandatory Read Gate directly to its owning stage file.
- Added mechanical worktree isolation, Kiro tool syncing, PreToolUse runtime guarding, auto-chained test-diff enforcement, and institutional knowledge compounding:
  - Added `worktree.mjs` (`create`/`list`/`clean` sibling worktrees with symlinked `_internal/`), synced `tools` from `agents/prompts/*.md` into `agents/kiro/*.json` via `sync-agents.mjs` (removing `"shell"` from `riftspec-planner.json`), added `hook-helper.mjs guard` + `hooks/riftspec-guard-pretool.json` (deterministic PreToolUse guard blocking secret reads/shell commands and destructive git/`sudo`), enforced `Branch:`/`Scope:`, `Reviewed Commit:`, `Evidence Quality` + `NOT VERIFIED`, and auto-invoked `test-diff.mjs --plan` in `verify-plan.mjs --require-review`, and added `lessons.mjs export-solution` for exporting durable fixes to git-tracked `docs/solutions/`.
- Refined guided-tour discovery and interviewing across `templates/AGENTS.md`, `agents/prompts/riftspec-architect.md` (and compiled per-app agents), `skills/riftspec-lifecycle/assets/discovery-round-template.md`, `skills/riftspec-lifecycle/references/lifecycle.md`, and `skills/riftspec-lifecycle/references/roles-and-standing-rules.md`:
  - Added non-blueprint queue fallback (`_internal/backlog.md` / `_internal/handoff.md` `## Decisions open`; never creating `docs/blueprints/questions.md` unasked) and brownfield `### Verified Baseline` fast-confirm (code outranks docs on mismatches).
  - Added 3-bucket separation (`### Scope Buckets` and `questions.md` row tags `[owner-decision]`, `[owner-fact]`, `[security]`, `[routine-default]`), 2–3 competing approaches before locking a greenfield Layer 2 Structure, delegated routine `a*` defaults with veto log (keeping security/Owner-only gated), stall-to-`spike/<slug>` pivot, partial-blueprint Stage 2 eligibility, Planning gap bounce-back to `riftspec-architect`, and verbatim Director relay for `riftspec-architect` rounds.
- Hardened development execution scripts and tests (`test-diff.mjs`, `progress.mjs`, `audit.mjs`, `verify-plan.mjs`, `lessons.mjs`, `gate.template.mjs`):
  - `test-diff.mjs`: auto-detects feature-branch merge-base when `--base` is omitted (catching committed + working-tree test edits), parses numbered `## 6. Existing tests changed` headings, detects assertion weakening (`WEAKENED` on added skips or net-deleted assertions), rejects unknown flags (`--from`/`--to`) with exit `2`, and broadens multi-language test patterns.
  - `progress.mjs`: resolves `info/exclude` via `git rev-parse --git-path` so linked git worktrees no longer crash with `ENOTDIR`.
  - `audit.mjs`: always runs `secrets` (with Shannon-entropy detection) and `code-patterns` on non-npm repos (`pyproject.toml`, `go.mod`, `Cargo.toml`, etc.) instead of skipping them.
  - `verify-plan.mjs`: enforces `Reviewed Commit:` freshness (`STALE REVIEW`), adds `--require-security` and auto-blocks `--require-review` on sibling `<slug>.security.md` `FAIL`/`ESCALATE`, adds `--seam <id>` per-seam filtering, respects custom `Riftspec Blueprints Directory:`, validates double-quoted `node -e "..."`, tracks `.review.rounds.json` per commit, and warns on missing/placeholder `Branch:`/`Scope:`.
  - `lessons.mjs`: preserves distinct prior evidence history instead of overwriting; `gate.template.mjs`: adds per-command timeouts and spawn error reporting.
- Upgraded Stage 2–5 execution templates, prompts, and debugging guidance: aligned `plan-template.md` and `plan-example.md` (`Systems-Thinking Map`, `Applicable Principles`, `Rejected Alternatives`, `Surprises & Discoveries`, vertical `RED → GREEN` seams), standardized `<slug>.review.md` (`Reviewed Commit:`, `### Evidence Quality` with `NOT VERIFIED`, Stage B stub & wiring check) and `<slug>.plan-review.md`, added Fresh-Evidence Rule, scoped TDD pragmatism, worktree `_internal/` symlink/runtime isolation, upgraded `riftspec-diagnosing-bugs/SKILL.md` with a Ring 1 Mandatory Read Gate row (`19,680` B / `~4,920` tokens), and synced embedded `riftspec-blueprints`.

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
