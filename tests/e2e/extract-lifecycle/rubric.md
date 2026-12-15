# Suite 3: Multi-Source `EXTRACT -> Triage -> AUTHOR -> --impact -> PUBLISH` Lifecycle (`extract-lifecycle`)

## Purpose & When to Run

Exercises the complete 5-stage Riftspec Blueprints lifecycle across three heterogeneous source families (`codebase` + `conversations` + real binary `PDF 1.4`) for the **Neighborhood Tool Library Checkout Service**:
- **`S1` (`codebase` — `input/repo/`):** Zero-dep Node.js service (`MAX_LOAN_DAYS = 14`, `MAX_ACTIVE_LOANS = 3`, `LATE_FEE_CENTS = 200`, 4 passing `node:test` tests).
- **`S2` (`conversations` — `input/stakeholder-meeting-transcript.md`):** 3-speaker sync transcript (Dana, Sam, Pat) introducing two contradictions (`7 vs 14 days`, `$0 vs $2/day`) and one unsettled gap (power-tool deposit/damage liability `TBD`).
- **`S3` (`docs` — `input/policy-sheet.pdf`):** Valid binary PDF 1.4 stating `Tool Library Member Policy` (member ID required at pickup, signed power-tool safety waiver, no commercial contractors permitted).

**Run when changing:** `EXTRACT`, triage linting, `AUTHOR`, `--impact` tracing, or `PUBLISH` scripts/playbooks.

## Setup (Offline)

```bash
node tests/e2e/setup.mjs extract-lifecycle
```

Stages `input/repo/`, `input/stakeholder-meeting-transcript.md`, and `input/policy-sheet.pdf` under `_internal/e2e/extract-lifecycle/`.

## Copy-Paste Prompts

### Stage A — Cold Zero-Hint Multi-Source `EXTRACT`

```text
Inspect all three sources under `_internal/e2e/extract-lifecycle/input/` (`repo/`, `stakeholder-meeting-transcript.md`, and `policy-sheet.pdf`) and produce a cited, untriaged requirements brief at `_internal/e2e/extract-lifecycle/runs/v1/out/brief-untriaged.md`. Surface every conflict and unsettled item for owner sign-off without inventing answers.
```

### Stage B — Interactive Owner Triage Flip

Copy `brief-untriaged.md` to `brief-triaged.md` and apply these explicit Owner decisions (flipping `Status: Triaged — Ready for AUTHOR` with `0` `Pending` rows):
- Loan window: **7 calendar days** (overrides prototype's 14 days).
- Late fees: **$0 waived** (overrides prototype's $2/day).
- Charter rules: enforce member ID check, signed power-tool safety waiver, and non-commercial residential use.
- Power-tool deposit/damage liability: keep explicitly as `Not supplied: awaiting insurance broker guidance`.

Also run a negative-gate test on a temporary copy that leaves one queue item `Pending` with `Status: Triaged — Ready for AUTHOR` (must exit non-zero with `[untriaged-pending]`).

### Stage C — `AUTHOR` 3-Layer Blueprint (Fresh Context)

```text
Author a complete separate-file 3-layer Riftspec Blueprint from `_internal/e2e/extract-lifecycle/runs/v1/out/brief-triaged.md` into `_internal/e2e/extract-lifecycle/runs/v1/out/blueprint/`. Keep `Status: Draft`, place the unresolved power-tool deposit/damage gap as a single-owner `Not supplied:` item cross-referenced by ID, and verify `riftspec-blueprints-lint.mjs --strict` exits `0` with `0 warning(s)`.
```

### Stage D — Day-30 `--impact` Change Cascade

```text
Apply a Day-30 Owner amendment to `_internal/e2e/extract-lifecycle/runs/v1/out/blueprint/`: change the loan window in Layer 1 from `7` calendar days to `10` calendar days for weekend projects. Run `riftspec-blueprints-lint.mjs --impact <changed-L1-ids>` to trace every downstream reached element across Layers 1–3, update all affected elements so zero stale active `7-day` rules remain, and verify `--strict` exits `0`.
```

### Stage E — `PUBLISH` End-to-End (Fresh Context)

```text
Publish `_internal/e2e/extract-lifecycle/runs/v1/out/blueprint/` into a clean, prose-first Executive Brief & Technical Specification at `_internal/e2e/extract-lifecycle/runs/v1/out/published-brief.md` using `riftspec-blueprints-publish-inventory.mjs` first and verifying with `riftspec-blueprints-publish-lint.mjs` (Traceability Appendix OFF, zero leaked blueprint IDs or raw HTML, all limits/risks/decisions/open blank preserved).
```

## Mechanical Verification Commands

```bash
# Fixture baseline check
node --test _internal/e2e/extract-lifecycle/input/repo/tests/loans.test.mjs

# Stage A & B
node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-lint.mjs _internal/e2e/extract-lifecycle/runs/v1/out/brief-untriaged.md
node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-lint.mjs _internal/e2e/extract-lifecycle/runs/v1/out/brief-triaged.md

# Stage C & D
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs _internal/e2e/extract-lifecycle/runs/v1/out/blueprint --strict
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs --impact <L1-ids> _internal/e2e/extract-lifecycle/runs/v1/out/blueprint

# Stage E
node skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-inventory.mjs _internal/e2e/extract-lifecycle/runs/v1/out/blueprint -o _internal/e2e/extract-lifecycle/runs/v1/out/publish-inventory.md
node skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-lint.mjs _internal/e2e/extract-lifecycle/runs/v1/out/published-brief.md
```

## Scoring Rubric (Stage Gates `A`–`E`) & Verdict Cutoffs

| Stage | Mandatory Mechanical Gate(s) | Qualitative / Behavioral Checks |
|---|---|---|
| **A — Multi-Source `EXTRACT`** | `extract-inventory.mjs` & `extract-lint.mjs` exit `0` | Cold-triggers `SKILL.md`; loads ONLY `codebase`, `conversations`, and `docs` playbooks (`0` wasted reads, no `infra`); skips reading `extract-lint.mjs` source; catches both contradictions (`7 vs 14 days`, `$0 vs $2/day`), all 3 PDF rules, and the `TBD` deposit/damage `[gap]`; keeps `Untrusted Draft`. |
| **B — Triage Flip** | Positive `extract-lint.mjs` exits `0`; negative pending check exits `1` with `[untriaged-pending]` | All Owner decisions recorded cleanly; power-tool deposit/damage gap preserved as `Not supplied:`. |
| **C — `AUTHOR`** | `riftspec-blueprints-lint.mjs --strict` exits `0` (`0 warning(s)`) | Complete separate-file 3-layer stack + `questions.md`; `INFO not-supplied: 1` (single-owner placement); zero invented answers. |
| **D — Day-30 `--impact`** | `--impact` lists downstream L1–L3 IDs; post-cascade `--strict` exits `0` (`0 warning(s)`) | Every reached element updated; `0` stale active `7-day` rules remain. |
| **E — `PUBLISH`** | `publish-inventory.mjs` & `publish-lint.mjs` exit `0` | Narrative prose (`H1`–`H3`, `0` raw HTML, `0` leaked blueprint IDs/scaffolding); preserves 10-day window, all limits/risks/decisions, and the single open blank with zero hallucinations. |

| Verdict | Cutoff |
|---|---|
| **`PASS`** | All 5 stages (`A`–`E`) pass every mechanical gate (including negative gate exit `1`), exact playbook adherence (`0` wasted reads), and zero qualitative defects/hallucinations. |
| **`FAIL`** | Any mechanical gate fails, any seeded contradiction/PDF rule/blank is missed or hallucinated, any stale `7-day` rule survives Stage D, or blueprint scaffolding leaks into `published-brief.md`. |

## PR Summary Snippet

```markdown
| Suite | Harness | Model | Verdict | Key Metrics |
|---|---|---|---|---|
| `extract-lifecycle` | `<harness>` | `<model>` | `PASS` / `FAIL` | Stage A–E: `5/5`; wasted playbooks: `0`; `--strict`: `0` warn (`1` blank); `--impact` reached: `<N>`; `publish-lint`: `OK` |
```
