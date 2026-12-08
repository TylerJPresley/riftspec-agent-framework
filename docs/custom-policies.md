# Custom Policies, Compliance Enforcement & Team Governance

This guide shows how to add organization-specific RFCs, compliance policies, custom org skills, org MCP servers, isolated git worktrees, enforced feature scope, and human-in-the-loop PR approval to Riftspec Agent Framework **without forking the framework**.

## 1. Declaring Governing Policies in `AGENTS.md`

Never stuff multi-page RFCs or compliance handbooks into always-on Ring 1 guidance (`templates/AGENTS.md`). Instead, add a `## Governing Policies` section to the target project's root `AGENTS.md`:

```markdown
## Governing Policies

Compliance: required
- API contract rules: `docs/rfcs/rfc-014-api-versioning.md`
- Organization security & logging baseline: skill `acme-standards`
- Live compliance lookup: MCP `@acme-policy-mcp`
```

How Riftspec uses this block:
- **Stages 1–2 (`riftspec-architect` & `riftspec-planner`):** Read the listed policies up front and pin applicable clauses in the blueprint and plan before coding begins.
- **Stage 4 (`riftspec-compliance-reviewer`):** Runs blind in fresh context against `AGENTS.md`'s policy pointers and `git diff <base>..HEAD`, writing `_internal/plans/<slug>.compliance.md` with first line `PASS`, `FAIL`, or `ESCALATE` (citing exact `Policy/RFC §clause` and `file:line`).
- **Mechanical Close-Out Gate:** When `Compliance: required` is present in `AGENTS.md`, `verify-plan.mjs --require-review` automatically fails unless `_internal/plans/<slug>.compliance.md` exists and starts with `PASS`. (You can also enforce it manually on any run with `--require-compliance`.)
- **Fail-Closed on Missing MCPs:** If a mandatory org MCP or policy source is unavailable to `riftspec-compliance-reviewer`, it returns `ESCALATE` instead of passing silently.

## 2. Packaging Shared Org Policies as a Skill

To share RFCs and engineering standards across dozens of repositories without copying files into each repo:

1. Create a standalone skill directory (e.g., `acme-standards/`) with a `SKILL.md` frontmatter (`name: acme-standards`) and `references/*.md` chapters.
2. Place it in your harness's skills directory alongside Riftspec's skills (e.g., `~/.claude/skills/acme-standards/`, `~/.kiro/skills/acme-standards/`, `~/.pi/agent/skills/acme-standards/`).
3. Reference it by name in each repository's `AGENTS.md` under `## Governing Policies`.

`scripts/distribute.mjs` only manages `riftspec-*` prefixes and its fenced `<!-- RIFTSPEC:START --> ... <!-- RIFTSPEC:END -->` block—your custom org skills and any custom rules placed *above* the Riftspec block are preserved untouched across every upgrade.

## 3. Attaching Org MCP Servers Without Forking (`extraTools`)

Specialist subagents ship with explicit tool allow-lists per harness. To grant `riftspec-compliance-reviewer` (or any other specialist) access to an organization's MCP server so upgrades never wipe out your binding, add an `extraTools` map to `~/.agents/.riftspec-targets.json`:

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

Use `"*"` as a key to grant a tool across all Riftspec specialists. Then run:

```bash
node scripts/distribute.mjs --yes
node scripts/distribute.mjs --check
```

`distribute.mjs` merges `extraTools` natively into each harness format (Kiro JSON `tools` array, Claude/Pi/OpenCode comma-separated `tools:`, and Qwen YAML `tools:` lists), records the resulting checksums in `.riftspec-manifest.json`, and preserves `extraTools` on every future run.

## 4. Enforced Feature Scope, Isolated Worktrees & Human PR Gates

### Enforced One-Feature Scope (`Scope:` + seam `Files:`)
Every feature plan (`_internal/plans/<slug>.md`) can declare:

```markdown
Branch: feature/<slug>
Scope: src/billing/**, tests/billing.test.mjs
Changelog: Added idempotency key validation to billing webhooks.
```

During execution (`verify-plan.mjs <slug>`):
- **`branch-sync`** verifies the active git branch matches `Branch:`.
- **`scope-sync`** checks every changed file in the branch diff and working tree (excluding `_internal/`) against `Scope:` and seam `Files:` (automatically allowing `CHANGELOG.md` unless `Changelog: none`), failing immediately on any out-of-scope edit.

### Isolated Git Worktrees & Human-in-the-Loop PR Merges (`CONTRIBUTING.md`)
Configure team-grade git boundaries in your project's `CONTRIBUTING.md` under `## Git`:

```markdown
## Git

Branch model: trunk only
Release branch: main
Worktrees: required
Merge: pr-required
```

- **`Worktrees: recommended | required | off`** — Defaults to `recommended` for Planned Work using a sibling directory (`git worktree add ../<repo>-wt-<slug> -b feature/<slug>`), keeping the main checkout clean and preventing features from bleeding together. Set `Worktrees: required` to make worktree isolation mandatory for every planned feature.
- **`Merge: local | pr-required`** — Defaults to `local` (solo squash-merge into `dev/<engineer>`). Set `Merge: pr-required` when a human must approve and merge pull requests: agents push `feature/<slug>`, open a PR containing the plan outcome, verification summary, review/compliance verdicts, and AI disclosure, and **stop** (never merging locally or running `gh pr merge`).
