# Structure: Repository & Project Anatomy

Intent: define the exact directory layout of `~/.agents`, the required file anatomy of every project repository, and how each concern lives in one home.
Applies: when maintaining `~/.agents`, bootstrapping or auditing a project repository, or resolving where a rule, state artifact, or script lives.

## 1. Layout of the Riftspec Agent Framework & Deployed Harnesses

Riftspec Agent Framework organizes all capabilities into self-contained skills (`skills/riftspec-*/`), specialist subagents (`agents/<app>/riftspec-*.{md,json}`), and one single always-on Ring 1 source (`templates/AGENTS.md`, deployed as `steering/riftspec.md` for Kiro or as a managed `<!-- RIFTSPEC:START --> ... <!-- RIFTSPEC:END -->` block in `AGENTS.md`, `CLAUDE.md`, `QWEN.md`, or `GEMINI.md` for Pi, Claude Code, Qwen Code, Gemini CLI, OpenCode, and Codex).

```text
riftspec-agent-framework/
├── templates/AGENTS.md # Single Ring 1 always-on source (deployed as steering/riftspec.md for Kiro or managed root block for other harnesses)
├── agents/             # Ring 2: Per-app subagent definitions compiled from agents/prompts/ by scripts/sync-agents.mjs
│   ├── prompts/        # Canonical prompt sources (8 Specialists; main agent gets riftspec-director persona via Ring 1)
│   ├── kiro/           # Kiro JSON permission templates (8 specialists: riftspec-*.json)
│   ├── pi/             # Pi subagents with Pi tool names & extension exclusions (8 specialists: riftspec-*.md)
│   ├── claude/         # Claude Code subagents with Claude tool names (8 specialists: riftspec-*.md)
│   ├── qwen/           # Qwen Code subagents with Qwen tool names & color enum (8 specialists: riftspec-*.md)
│   └── opencode/       # OpenCode subagents (8 specialists: riftspec-*.md)
├── hooks/              # Kiro hooks: SessionStart handoff (riftspec-handoff-start.json) & PreToolUse guard (riftspec-guard-pretool.json)
├── skills/             # Ring 2 & Ring 3: Self-contained capability routers (SKILL.md + references/ + assets/ + scripts/)
│   ├── riftspec-blueprints/       # 3-layer specification standard, guides, templates, extract, linter, export & publish tools
│   ├── riftspec-interfaces/       # 3-axis human-product interface skill (Core I1–I7, Web/Mobile/Desktop/CLI, stack/brand, 106-pair WCAG gate)
│   ├── riftspec-engineering/      # Language-agnostic engineering craft (E1–E7, 7 core domains, 5 archetypes, debugging, security & audit.mjs)
│   ├── riftspec-lifecycle/        # Master lifecycle router:
│   │   ├── references/          # vision.md, structure.md, lifecycle.md, stage-1-discovery.md..stage-5-closeout.md, roles-and-standing-rules.md
│   │   ├── assets/              # Starter templates (AGENTS, CONTRIBUTING, README, gate.mjs, plan, handoff, discovery)
│   │   └── scripts/             # verify-plan.mjs, test-diff.mjs, worktree.mjs, hook-helper.mjs, steering-lint.mjs, progress.mjs, lessons.mjs, research-index.mjs, push.mjs, ctx.mjs, kiro-usage.mjs, usage-breakdown.mjs
│   ├── riftspec-optimization-loop/# Measure-change-verify optimization loop
│   └── riftspec-teach/            # Primary-source spaced-retrieval teaching workspace
├── scripts/            # Repo maintainer scripts (distribute.mjs, sync-agents.mjs, sync-skill.mjs, version-check.mjs, links-check.mjs)
└── tests/              # Repo unit test suite (*.test.mjs) & public contributor E2E suites (tests/e2e/ — never distributed to target harnesses)
```

## 2. Standard Project Repository Anatomy

Every project repository separates human governance, agent execution rules, product specifications, and ephemeral working state into distinct homes. Neither file copies another:

| Path | Owner / Writer | Purpose |
|------|----------------|---------|
| `docs/blueprints/` | `riftspec-architect` (with Owner approval) | Product specifications in `riftspec-blueprints` format (`rsb-vision.md`, `rsb-structure.md`, `rsb-detail-<part>.md`, or single blueprint file) plus `questions.md`. Configurable in `AGENTS.md` via `Riftspec Blueprints Directory:`. |
| `docs/solutions/` *(optional)* | `riftspec-documenter` / `riftspec-director` (via `lessons.mjs export-solution`) | Git-tracked institutional notes capturing solved bugs, traps, and operational invariants so future `riftspec-planner` passes inherit them across clones and teams. |
| `AGENTS.md` | `riftspec-documenter` (only on Owner direction) | Agent execution rules: exact build/test/lint commands with flags, tech stack, directory map, conventions, license allow-list (`Licenses allowed:`), optional `## Governing Policies` (`Compliance: required \| advisory`), and boundaries (`Always`, `Ask first`, `Never`). Links to `CONTRIBUTING.md`. |
| `CONTRIBUTING.md` | `riftspec-documenter` (with Owner approval) | Human workflow and governance binding every contributor (human or agent): `## Git` branch model (`gitflow` or `trunk only`), engineer branch pattern (`dev/<engineer>`), worktree policy (`Worktrees: recommended \| required \| off`), merge mode (`Merge: local \| pr-required`), PR checklist, testing bar, and dependency rules. |
| `README.md` | `riftspec-documenter` | For people: what the project is, installation, and usage. Carries the bold agents pointer line right after the title linking to `AGENTS.md`. |
| `gate.mjs` | `riftspec-implementer` (reviewed by `riftspec-reviewer`) | Executable root project quality gate (`node gate.mjs`). Runs typecheck, lint, and tests; exits `0` on pass. Any loosening requires explicit Owner approval. |
| `_internal/` | All agents (by write scope) | Gitignored working folder ("the thinking folder") holding cross-session continuity and verification verdicts. Never shipped. |

## 3. Bootstrapping Missing Project Files

When starting work in a project that lacks `README.md`, `CONTRIBUTING.md`, `AGENTS.md`, or `gate.mjs`:

1. **Name and ask first:** Name the missing file and offer to create it from `~/.agents/skills/riftspec-lifecycle/assets/`. Never write a starter file without the Owner's explicit yes.
2. **Load the template and guide:**
   - For `AGENTS.md`: read `~/.agents/skills/riftspec-lifecycle/assets/agents-guide.md` and copy `~/.agents/skills/riftspec-lifecycle/assets/AGENTS.template.md`. Include `Licenses allowed:` with accepted SPDX IDs for `audit.mjs`.
   - For `CONTRIBUTING.md`: read `~/.agents/skills/riftspec-lifecycle/assets/contributing-guide.md` and copy `~/.agents/skills/riftspec-lifecycle/assets/CONTRIBUTING.template.md`.
   - For `README.md`: read `~/.agents/skills/riftspec-lifecycle/assets/readme-guide.md` and copy `~/.agents/skills/riftspec-lifecycle/assets/README.template.md`.
   - For `gate.mjs`: copy `~/.agents/skills/riftspec-lifecycle/assets/gate.template.mjs` and populate the project's real checks.
3. **Fill from real project sources:** Inspect `package.json`, build files, and existing docs to fill every placeholder. Ask once for any fact not present in the repo.
4. **Resolve missing Git facts:** When a git repo's `CONTRIBUTING.md` lacks a `## Git` section, ask the Owner in one quick-check round on the `CONTRIBUTING.md ## Git` plane with recommended defaults:
   - `1.` Branch model: `a*` gitflow (`main` + `develop` + `dev/<engineer>`) or `b` trunk only (`main` + `dev/<engineer>`).
   - `2.` Release and integration branch names (default: `main` and `develop`).
   - `3.` Engineer branch pattern (default: `dev/<engineer>` derived from `git config user.name`).
   - `4.` Worktree mode (default: `Worktrees: recommended` at `../<repo>-wt-<slug>`).
   - `5.` Merge mode (default: `Merge: local`, or `pr-required` for human-approved PRs).
   Write the confirmed answers to `## Git` in `CONTRIBUTING.md`.
5. **Shared Markdown rules for project files:**
   - Structure comes from headings; bold and italics carry no structural weight (except the bold agents pointer line at the top of `README.md`).
   - Backticks wrap only real identifiers, paths, and runnable commands.
   - Setup, build, test, and lint commands live once in `AGENTS.md`; `README.md` and `CONTRIBUTING.md` link to `AGENTS.md` rather than duplicating commands.

## 4. The Thinking Folder (`_internal/`)

All working state lives inside `<project>/_internal/` (gitignored), never in `/tmp` or scattered in the repo root. The test for what stays in `_internal/`: **a future session would otherwise have to pay tokens or time to recreate it.**

```text
<project>/_internal/
├── handoff.md          # Short active state note (<6000 chars) read at session start (managed via progress.mjs)
├── backlog.md          # Groomed unscheduled work items (`open`, `promoted:<slug>`, `done`, `dropped`), distinct from `questions.md` and `proposals/`
├── decisions.md        # Append-only log: one dated line per agent decision with reason
├── lessons.md          # Recurring mistake tracker (managed via lessons.mjs; promoted at count >= 3)
├── plans/              # Active feature plans and independent verification verdicts
│   ├── <slug>.md       # Feature plan written by Planner
│   ├── <slug>.criteria # Runnable acceptance criteria (name :: command) checked by verify-plan.mjs
│   ├── <slug>.plan-review.md # Optional Pre-Build Plan Red-Team verdict (first line PASS or FAIL)
│   ├── <slug>.review.md   # Independent Reviewer verdict (first line PASS or FAIL + Reviewed Commit + Evidence Quality)
│   ├── <slug>.security.md # Security Reviewer report (first line PASS, FAIL, or ESCALATE)
│   ├── <slug>.compliance.md # Optional Compliance Reviewer verdict (first line PASS, FAIL, or ESCALATE)
│   └── archive/        # Closed or dropped plans moved here upon feature completion
├── proposals/          # Detailed change proposals (RFCs, steering/skill/script promotions) awaiting Owner sign-off (optionally linked from backlog.md)
├── research/           # Durable research cache (managed via research-index.mjs)
│   ├── index.md        # Generated index of all cached sources and findings
│   ├── sources/        # Fetched external docs or local file snapshots with frontmatter & sha256
│   └── findings/       # Synthesized answers citing source slugs in `from:` frontmatter
├── tools/              # Reusable project-specific test/verification helpers (e.g., loopback fakes, pty drivers)
├── scratch/            # Temporary working files and isolated HOME environments (cleared when done)
└── backups/            # Pre-edit backups of files outside the project repo (cleared when done)
```

## 5. Deterministic Scripts (`~/.agents/skills/riftspec-*/scripts/`)

Run scripts from the target project's working directory (`node ~/.agents/skills/<skill>/scripts/<script>.mjs`):

| Script | Purpose | Command |
|--------|---------|---------|
| `verify-plan.mjs` | Executes a plan's `.criteria` (all or `--seam <id>`), verifies `Branch:` and `Scope:` / seam `Files:` diff sync, enforces `--require-review` (checking `Reviewed Commit:` against `HEAD`, auto-running `test-diff.mjs --plan`, and blocking on sibling `.security.md` `FAIL`/`ESCALATE`), `--require-security`, and opt-in `Compliance: required` verdicts. | `node ~/.agents/skills/riftspec-lifecycle/scripts/verify-plan.mjs [--seam <id>] [--require-review] [--require-security] _internal/plans/<slug>.criteria` |
| `test-diff.mjs` | Auto-detects branch diffs (or `--base <ref> --head <ref>`), reconciles modified existing tests against `## 6. Existing tests changed` via `--plan`, and flags `WEAKENED` assertions (`.skip`, deleted asserts). | `node ~/.agents/skills/riftspec-lifecycle/scripts/test-diff.mjs [--base <ref>] [--head <ref>] --plan _internal/plans/<slug>.md` |
| `worktree.mjs` | Provisions and cleans isolated sibling git worktrees (`../<repo>-wt-<slug>` on `feature/<slug>`) with a symlinked `_internal/` directory so plans, handoffs, and reviews never split-brain. | `node ~/.agents/skills/riftspec-lifecycle/scripts/worktree.mjs <create\|list\|clean> [slug] [--delete-branch]` |
| `hook-helper.mjs` | Deterministic hook runtime (`handoff` for SessionStart context injection; `lint` for blueprint auto-lint; `guard` paired with `hooks/riftspec-guard-pretool.json` to block secret reads and destructive shell commands). | `node ~/.agents/skills/riftspec-lifecycle/scripts/hook-helper.mjs <handoff\|lint\|guard>` |
| `audit.mjs` | Scans dependencies, licenses, install scripts, secrets, and code patterns into `_internal/scratch/audit/`. | `timeout 300 node ~/.agents/skills/riftspec-engineering/scripts/audit.mjs` |
| `riftspec-engineering-verify.mjs` | Verifies `riftspec-engineering` script syntax, frontmatter, links, zero personal paths, and 0 orphan references. | `node ~/.agents/skills/riftspec-engineering/scripts/riftspec-engineering-verify.mjs` |
| `riftspec-interfaces-verify.mjs` | Verifies `riftspec-interfaces` script syntax, frontmatter, links, 0 orphan references, and Web Axis 3 theme CSS (28 tokens + 106 WCAG pairs; pass `--theme-css <path>` for brand overrides). | `node ~/.agents/skills/riftspec-interfaces/scripts/riftspec-interfaces-verify.mjs` |
| `progress.mjs` | Updates or checks `_internal/handoff.md` state. | `node ~/.agents/skills/riftspec-lifecycle/scripts/progress.mjs` |
| `lessons.mjs` | Records recurring friction (`add`), lists patterns seen ≥3 times (`list ready`), marks promoted (`promote`), or exports solved institutional fixes into git-tracked `docs/solutions/` (`export-solution`). | `node ~/.agents/skills/riftspec-lifecycle/scripts/lessons.mjs <add\|list ready\|promote\|export-solution>` |
| `research-index.mjs` | Rebuilds and validates `_internal/research/index.md` frontmatter and dates. | `node ~/.agents/skills/riftspec-lifecycle/scripts/research-index.mjs [--check]` |
| `steering-lint.mjs` | Lints `templates/` (or `steering/`) (`Intent:`/`Applies:` headers, duplicate 60+ char lines) and `skills/` frontmatter. | `node ~/.agents/skills/riftspec-lifecycle/scripts/steering-lint.mjs` |
| `push.mjs` | Safely pushes a completed branch to `origin` from a clean tree (refuses `main`/`develop` without `--integrate`, never forces). | `node ~/.agents/skills/riftspec-lifecycle/scripts/push.mjs [--dry-run] [--integrate]` |
| `ctx.mjs` | Optional Kiro CLI diagnostic: inspects `~/.kiro/sessions/cli` to report active session context utilization percentage and reset recommendation (other harnesses use their native context indicator). | `node ~/.agents/skills/riftspec-lifecycle/scripts/ctx.mjs` |
| `kiro-usage.mjs` | Optional Kiro CLI diagnostic: summarizes session credit, token, and transcript model-call metrics (`latest`, `all`, `by-session`, `by-context`) from `~/.kiro/sessions/cli`. | `node ~/.agents/skills/riftspec-lifecycle/scripts/kiro-usage.mjs [latest\|all\|by-session\|by-context]` |
| `usage-breakdown.mjs` | Optional Kiro CLI diagnostic: attributes re-sent transcript context volume (`bytes × later calls`) by category and top items for a Kiro CLI session in `~/.kiro/sessions/cli`. | `node ~/.agents/skills/riftspec-lifecycle/scripts/usage-breakdown.mjs [session-id-prefix\|latest] [--top N]` |
