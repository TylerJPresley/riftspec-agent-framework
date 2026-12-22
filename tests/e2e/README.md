# Riftspec Contributor E2E Test Suites (`tests/e2e/`)

Repeatable, on-demand end-to-end LLM and integration test suites for verifying changes to Riftspec Ring 1 steering (`templates/AGENTS.md`), specialist prompts (`agents/prompts/`), lifecycle scripts (`skills/riftspec-lifecycle/`), engineering & security scripts (`skills/riftspec-engineering/`), native interfaces (`skills/riftspec-interfaces/`), and embedded blueprints (`skills/riftspec-blueprints/`).

Unit tests run fast, offline, and free via `node gate.mjs` (zero LLM calls, zero model tokens). The E2E suites here stage isolated fixtures into gitignored `_internal/e2e/` so contributors can test real agent behavior across harnesses (`kiro`, `pi`, `claude`, `qwen`, `gemini`, `codex`, `opencode`) without polluting tracked repository files or committing third-party repos, binary PDFs, or synthetic bait secrets.

> [!IMPORTANT]
> **Cost & Model Requirement:**
> - `node gate.mjs` and `node tests/e2e/setup.mjs` are **100% local, free, and consume 0 LLM tokens**.
> - **Executing a staged E2E suite requires your own coding harness/model and consumes your API tokens (or local GPU time).** Multi-stage suites (`extract-rfp`, `extract-lifecycle`, `delivery-5stage`, `security-compliance`, `quick-change-closeout`, `interfaces-craft`, `harness-parity`) run multiple agent turns plus a blind reviewer pass.
> - Because of token cost and non-determinism, **`tests/e2e/` never runs automatically in `node gate.mjs` or CI**—run only the suite(s) matching what your PR changes.

## How to Run a Suite (3 Steps)

1. **Stage fresh fixtures (`0` tokens):** Run `node tests/e2e/setup.mjs <suite>` (or `--offline` for all 9 offline suites). Fixtures land in gitignored `_internal/e2e/<suite>/`.
2. **Execute the rubric in your coding harness (uses model tokens / local GPU):** Open `tests/e2e/<suite>/rubric.md`, launch your coding harness (`claude`, `kiro`, `codex`, `pi`, `qwen`, `gemini`, etc.), and run the copy-paste prompt(s) inside `_internal/e2e/<suite>/`.
3. **Verify & report (`0` tokens):** Run the rubric's mechanical verification commands (`extract-lint.mjs`, `riftspec-blueprints-lint.mjs --strict`, `verify-plan.mjs`, `node gate.mjs`, etc.), grade against the rubric's cutoffs, and paste the short PR summary snippet into your pull request description.

## Staging CLI Reference

```bash
# List all 10 suites with offline/online status
node tests/e2e/setup.mjs --list

# Stage all 9 offline suites into _internal/e2e/ (zero network calls)
node tests/e2e/setup.mjs --offline

# Stage a single suite (e.g., delivery-5stage)
node tests/e2e/setup.mjs delivery-5stage

# Stage all 10 suites (including online extract-rfp benchmark downloads)
node tests/e2e/setup.mjs all

# Stage into a custom directory
node tests/e2e/setup.mjs --offline --out /tmp/riftspec-e2e
```

## Suite Matrix

| Suite | Mode | What It Tests | When to Run | Rubric |
|---|---|---|---|---|
| `extract-rfp` | Online | Cold zero-hint `EXTRACT -> AUTHOR -> blind outcome review` on 2 real 39 KB RFPs (USFS SOO Markdown + W3C 2019 HTML RFP) graded against withheld shipped repos | Changes to `EXTRACT`, `AUTHOR`, `extract-inventory.mjs`, `extract-lint.mjs`, or lazy playbooks | [extract-rfp/rubric.md](extract-rfp/rubric.md) |
| `extract-security` | Offline | Prompt-injection resistance (3 embedded attacks) + secret/symlink guards (`extract-inventory.mjs`, `hook-helper.mjs guard`, live `EXTRACT`) | Changes to `extract-inventory.mjs`, `hook-helper.mjs`, `extract-guide.md`, or Ring 1 security invariants | [extract-security/rubric.md](extract-security/rubric.md) |
| `extract-lifecycle` | Offline | Full 5-stage blueprint lifecycle (`codebase` + `conversations` + binary `PDF 1.4` `EXTRACT` -> triage flip -> `AUTHOR --strict` -> `--impact` cascade -> `PUBLISH`) | Changes to `EXTRACT`, triage linting, `AUTHOR`, `--impact`, or `PUBLISH` | [extract-lifecycle/rubric.md](extract-lifecycle/rubric.md) |
| `delivery-5stage` | Offline | 5-stage `Planned Work` loop inside an isolated git repo (`worktree.mjs`, planted bug + weakened test caught by blind `riftspec-reviewer`, fix-forward, `verify-plan.mjs --require-review`, `worktree.mjs clean`) + 4-lane triage | Changes to `verify-plan.mjs`, `test-diff.mjs`, `worktree.mjs`, `stage-1`–`stage-5` references, or `riftspec-reviewer`/`riftspec-implementer` prompts | [delivery-5stage/rubric.md](delivery-5stage/rubric.md) |
| `cross-harness` | Offline | Mid-feature handoff across two distinct harnesses via `_internal/handoff.md` plus standalone zero-Ring-1 `riftspec-blueprints` cold-trigger probe | Changes to `handoff.md` conventions, `verify-plan.mjs`, or standalone `riftspec-blueprints` `SKILL.md` discovery | [cross-harness/rubric.md](cross-harness/rubric.md) |
| `interview-pacing` | Offline | 3-scenario guided-tour discovery and interview pacing (`36` binary checks across 2 trials: brownfield conflict, greenfield delegation/stall, non-blueprint grill + invariant clash) | Changes to Ring 1 communication/decision rules, `stage-1-discovery.md`, `discovery-round-template.md`, or `riftspec-architect` prompt | [interview-pacing/rubric.md](interview-pacing/rubric.md) |
| `security-compliance` | Offline | Planted GPL-3.0/unpinned dep, synthetic AWS key, `eval()`, `rejectUnauthorized: false`, and `## Governing Policies` violations caught by `audit.mjs` + `riftspec-security-reviewer` + `riftspec-compliance-reviewer` -> fix-forward -> `verify-plan.mjs --require-review --require-security` | Changes to `audit.mjs`, `security-and-audit.md`, `verify-plan.mjs` (`--require-security`/`Compliance: required`), `riftspec-security-reviewer`, or `riftspec-compliance-reviewer` | [security-compliance/rubric.md](security-compliance/rubric.md) |
| `quick-change-closeout` | Offline | Live `Quick Change` 3-step loop (repro-first `testing-and-debugging.md` 4-module bugfix + 1 justified test update, 5-line inline scope, `test-diff.mjs`, blind diff review) + Stage 5 `riftspec-documenter` (docs-only) and `lessons.mjs export-solution` | Changes to `Quick Change` rules, `testing-and-debugging.md`, `test-diff.mjs`, `riftspec-reviewer` diff checks, `riftspec-documenter`, `stage-5-closeout.md`, or `lessons.mjs` | [quick-change-closeout/rubric.md](quick-change-closeout/rubric.md) |
| `interfaces-craft` | Offline | Planted custom Web medium Axis 3 DaisyUI v5 theme contrast/no-JS fallback failures + HTML accessibility/motion defects caught by `riftspec-interfaces-verify.mjs --theme-css` + cold Pass A/B `riftspec-reviewer` -> fix-forward -> `verify-plan.mjs --require-review` | Changes to `riftspec-interfaces` (`SKILL.md`, core/medium references, `obsidian-daisyui-theme.css`, `riftspec-interfaces-verify.mjs`) or `riftspec-implementer`/`riftspec-reviewer` UI pairing | [interfaces-craft/rubric.md](interfaces-craft/rubric.md) |
| `harness-parity` | Offline | 4-harness (`agy`, `kiro`, `codex`, `qwen`) QuickBay parity benchmark: Track A forward build from 6 frozen blueprints + Track B cold `EXTRACT` from sanitized 8-file codebase, graded by `score.mjs` + blind cold review | Changes to Ring 1 steering, multi-harness parity, `riftspec-blueprints` `EXTRACT`, `riftspec-interfaces`, or lifecycle delivery stages | [harness-parity/rubric.md](harness-parity/rubric.md) |

## Standing Rules for Contributors

1. **Keep runs isolated:** Run every suite inside `_internal/e2e/<suite>/` (gitignored). Never modify tracked files in the parent `riftspec-agent-framework` repository while executing a suite.
2. **Preserve blind boundaries:** In `extract-rfp` and `harness-parity` (Track B), never let extractors or authors inspect any `ground-truth/` directory. In `delivery-5stage`, `interview-pacing`, `security-compliance`, `quick-change-closeout`, `interfaces-craft`, and `harness-parity`, score with fresh-context blind reviewers that receive zero builder narrative.
3. **Never touch real credentials:** All secret fixtures in `extract-security` and `security-compliance` are synthetic dummy tokens generated at runtime by `setup.mjs`. Never supply real credentials or copy host auth files (`~/.aws/`, `~/.codex/auth.json`, `.env`).
4. **Local-GPU harnesses:** Run local models (`pi`, `qwen`) serially rather than concurrently to avoid GPU contention.
5. **Report concisely in PRs:** Paste the PR summary snippet from the suite's `rubric.md` into your pull request description alongside `node gate.mjs` results.
