# Contributing to Riftspec Agent Framework

Rules and execution commands for AI agents live in [AGENTS.md](AGENTS.md). What follows binds people and agents alike.

## How to Contribute

- **Bugs and small fixes:** Open a pull request directly with a clear reproduction or test case in `tests/*.test.mjs`.
- **Rule, skill, or agent changes:** Open an issue first to discuss the behavioral trade-off and token budget impact before changing `AGENTS.md`, `templates/AGENTS.md`, `agents/`, or `skills/`.
- **AI assistance:** AI-assisted pull requests are welcome. Disclose the harness/model used in the pull request description, and confirm that a human reviewed the diff and verified `node gate.mjs`.

## Git

- Branch model: trunk only
- Release branch: `main`
- Working branches: `feature/<slug>` (or fork branches for external contributors); `spike/<slug>` for throwaway exploration
- Worktrees: recommended (default sibling path: `../riftspec-agent-framework-wt-<slug>`)
- Merge: local (maintainer integrates `feature/<slug>` to `main`; external contributors open pull requests)
- Each logical checklist item in a plan is one commit using Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
- Maintainer integration pushes run through `node skills/riftspec-lifecycle/scripts/push.mjs --integrate` from a clean tree.
- Never force-push or delete remote branches; release tags are created by the repository owner.

## Testing Before a PR

1. **Deterministic gate (required for every PR — free, offline, `0` LLM tokens):** Run `node gate.mjs` from the repository root (`steering-lint` + all `tests/*.test.mjs` inside an isolated `TMPDIR`). It never calls an LLM or hits the network.
2. **Contributor E2E suites (recommended when changing prompts, skills, stages, or scripts — requires your own model/tokens):**
   - Staging fixtures with `node tests/e2e/setup.mjs` is local and free (`0` tokens), writing into gitignored `_internal/e2e/`.
   - **Running a staged suite requires a live coding harness/model (`claude`, `kiro`, `codex`, `pi`, `qwen`, `gemini`, etc.) and consumes your own API tokens (or local GPU time).** These suites never run automatically in `node gate.mjs` or CI.
   - Run only the suite(s) matching your change by following each suite's `rubric.md`, then paste its PR summary snippet into your pull request description. Full walkthrough: [tests/e2e/README.md](tests/e2e/README.md).

| Suite | Mode | Run When Changing | Rubric |
|---|---|---|---|
| `extract-rfp` | Online | `EXTRACT`, `AUTHOR`, `extract-inventory.mjs`, `extract-lint.mjs`, lazy playbooks | [tests/e2e/extract-rfp/rubric.md](tests/e2e/extract-rfp/rubric.md) |
| `extract-security` | Offline | `extract-inventory.mjs`, `hook-helper.mjs`, `extract-guide.md`, Ring 1 security invariants | [tests/e2e/extract-security/rubric.md](tests/e2e/extract-security/rubric.md) |
| `extract-lifecycle` | Offline | `EXTRACT`, triage linting, `AUTHOR`, `--impact`, or `PUBLISH` | [tests/e2e/extract-lifecycle/rubric.md](tests/e2e/extract-lifecycle/rubric.md) |
| `delivery-5stage` | Offline | `verify-plan.mjs`, `test-diff.mjs`, `worktree.mjs`, `stage-1`–`stage-5` references, reviewer/implementer prompts | [tests/e2e/delivery-5stage/rubric.md](tests/e2e/delivery-5stage/rubric.md) |
| `cross-harness` | Offline | `_internal/handoff.md` conventions, `verify-plan.mjs`, standalone `riftspec-blueprints` `SKILL.md` | [tests/e2e/cross-harness/rubric.md](tests/e2e/cross-harness/rubric.md) |
| `interview-pacing` | Offline | Ring 1 communication/decision rules, `stage-1-discovery.md`, `discovery-round-template.md`, `riftspec-architect` | [tests/e2e/interview-pacing/rubric.md](tests/e2e/interview-pacing/rubric.md) |
| `security-compliance` | Offline | `audit.mjs`, `security-and-audit.md`, `verify-plan.mjs` (`--require-security`/`Compliance: required`), security/compliance reviewers | [tests/e2e/security-compliance/rubric.md](tests/e2e/security-compliance/rubric.md) |
| `quick-change-closeout` | Offline | `Quick Change` rules, `testing-and-debugging.md`, `test-diff.mjs`, `riftspec-documenter`, `stage-5-closeout.md`, `lessons.mjs` | [tests/e2e/quick-change-closeout/rubric.md](tests/e2e/quick-change-closeout/rubric.md) |
| `interfaces-craft` | Offline | `riftspec-interfaces` (`SKILL.md`, `obsidian-daisyui-theme.css`, `riftspec-interfaces-verify.mjs`) or UI implementer/reviewer pairing | [tests/e2e/interfaces-craft/rubric.md](tests/e2e/interfaces-craft/rubric.md) |
| `harness-parity` | Offline | Ring 1 steering, multi-harness parity, `riftspec-blueprints` `EXTRACT`, `riftspec-interfaces`, or delivery stages | [tests/e2e/harness-parity/rubric.md](tests/e2e/harness-parity/rubric.md) |

## Verification Checklist

Before opening a pull request or integrating to `main`:

- [ ] `node gate.mjs` passes with zero warnings or leftover temporary files.
- [ ] `node scripts/distribute.mjs --dry-run` (and `node scripts/distribute.mjs --check` when deployed) succeeds cleanly.
- [ ] Every changed or added script behavior has a matching test in `tests/*.test.mjs`.
- [ ] Always-on steering stays within the `5,000`-token Ring 1 budget (mechanically enforced by `node skills/riftspec-lifecycle/scripts/steering-lint.mjs --steering-dir templates --skills-dir skills`, currently `~3.4k` tokens).
- [ ] No secrets, personal paths, or machine-local state are included in the diff.
