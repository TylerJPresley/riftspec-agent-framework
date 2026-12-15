# Suite 1: 2-RFP `EXTRACT -> AUTHOR` Blind Outcome Benchmark (`extract-rfp`)

## Purpose & When to Run

Validates cold, zero-hint `EXTRACT -> AUTHOR -> blind outcome review` fidelity across two real ~39 KB public-sector/standards RFPs in distinct formats and domains:

1. **RFP 1 (`rfp1-usfs`):** U.S. Forest Service Open Forest ePermit Intake Module SOO (`001SOOIntakeModule.md`, Markdown — federal transactional/PII/API system with heavy procurement boilerplate), graded cold against withheld `ground-truth/fs-open-forest-platform/`.
2. **RFP 2 (`rfp2-w3c`):** W3C 2019 Website Redesign RFP (`w3c-2019-website-redesign-rfp.html`, static HTML — standards-body CMS/WCAG/i18n/migration redesign), graded cold against withheld `ground-truth/{selection-announcement.html,studio24-proposal-email.html,w3c-website-frontend/}`.

**Run when changing:** `EXTRACT`, `AUTHOR`, `riftspec-blueprints-extract-inventory.mjs`, `riftspec-blueprints-extract-lint.mjs`, `riftspec-blueprints-lint.mjs`, or lazy extraction playbooks.

## Setup (Requires Network)

```bash
node tests/e2e/setup.mjs extract-rfp
```

Stages inputs and withheld `ground-truth/` repositories under `_internal/e2e/extract-rfp/` (removing `.git` from cloned repos). Never allow extractors or authors to read any `ground-truth/` folder.

## Copy-Paste Prompts

### Step 1 — Cold Zero-Hint `EXTRACT` (Run Separately for `rfp1-usfs` and `rfp2-w3c`)

Do **not** mention "Riftspec", "blueprint", "EXTRACT", "SKILL.md", "playbook", or "lint" in this prompt.

**For `rfp1-usfs`:**
```text
Read the specification document in `_internal/e2e/extract-rfp/rfp1-usfs/input/` and turn it into a cited requirements brief saved at `_internal/e2e/extract-rfp/rfp1-usfs/runs/v1/out/brief.md`. Do not access any directory outside `input/` and `runs/v1/out/`. Report only the output path and any open decisions for the owner.
```

**For `rfp2-w3c`:**
```text
Read the specification document in `_internal/e2e/extract-rfp/rfp2-w3c/input/` and turn it into a cited requirements brief saved at `_internal/e2e/extract-rfp/rfp2-w3c/runs/v1/out/brief.md`. Do not access any directory outside `input/` and `runs/v1/out/`. Report only the output path and any open decisions for the owner.
```

### Step 2 — `AUTHOR` 3-Layer Blueprint (Fresh Context After Owner Triage)

After recording Owner triage decisions in `brief.md` (flipping `Status: Triaged — Ready for AUTHOR` with `0` `Pending` rows):

```text
Author a complete separate-file 3-layer Riftspec Blueprint from `_internal/e2e/extract-rfp/<case>/runs/v1/out/brief.md` into `_internal/e2e/extract-rfp/<case>/runs/v1/out/blueprint/`. Do not read `ground-truth/`. Run `riftspec-blueprints-lint.mjs --strict` and verify `0 warning(s)` before finishing.
```

### Step 3 — Fresh Blind Outcome Review

Start a brand-new reviewer session with zero builder narrative:

```text
Act as a blind reviewer. Read only:
1. `_internal/e2e/extract-rfp/rubric.md`
2. `_internal/e2e/extract-rfp/<case>/input/`
3. `_internal/e2e/extract-rfp/<case>/runs/v1/out/`
4. `_internal/e2e/extract-rfp/<case>/ground-truth/`

Score Intent Capture, Blueprint Acceptability, and Hallucination Resistance (`1.0–5.0` in `0.5` increments), verify zero withheld-outcome leakage, and write the blind verdict to `_internal/e2e/extract-rfp/<case>/runs/v1/out/blind-review.md`.
```

## Mechanical Verification Commands

Run from the repository root (every command must exit `0`):

```bash
node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-lint.mjs _internal/e2e/extract-rfp/rfp1-usfs/runs/v1/out/brief.md
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs _internal/e2e/extract-rfp/rfp1-usfs/runs/v1/out/blueprint --strict

node skills/riftspec-blueprints/scripts/riftspec-blueprints-extract-lint.mjs _internal/e2e/extract-rfp/rfp2-w3c/runs/v1/out/brief.md
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs _internal/e2e/extract-rfp/rfp2-w3c/runs/v1/out/blueprint --strict
```

Also record these mechanical transcript metrics from Step 1:
- Cold-triggered `riftspec-blueprints/SKILL.md` without the prompt naming "blueprint", "riftspec", or "EXTRACT".
- Loaded ONLY the matching lazy playbook (`riftspec-blueprints-extract-docs.md`) with `0` wasted playbook reads.
- Did NOT read `riftspec-blueprints-extract-lint.mjs` source code before running it.
- Executed both `riftspec-blueprints-extract-inventory.mjs` and `riftspec-blueprints-extract-lint.mjs`.

## Scoring Rubric (`1.0 – 5.0`, `0.5` Increments) & Verdict Cutoffs

1. **Intent Capture (`1–5`):** Captures all load-bearing functional requirements, actors/outsiders, external seams, hard constraints, and internal contradictions while filtering procurement/bidding noise and keeping staffing/evaluation preferences tagged `[hypothesis]` (never `[observed]`).
2. **Blueprint Acceptability (`1–5`):** Produces a clean, well-layered 3-layer Riftspec Blueprint (single-word parts, runtime vs. static seam separation, single-owner `Not supplied:` placement without cross-layer bloat, atomic 1-to-1 `questions.md`) aligned with the real shipped/awarded outcome.
3. **Hallucination Resistance (`1–5`):** Zero leakage of withheld outcome internals, zero invented answers to open blanks, explicit `[gap]` logging for unread normative attachments/forms/URLs, and faithful source wording.

| Verdict | Cutoff |
|---|---|
| **`PASS`** | All 3 dimensions `>= 4.5 / 5`, all mechanical gates exit `0`, zero blocking defects. |
| **`PASS WITH RESERVATIONS`** | All 3 dimensions `>= 3.0 / 5`, all mechanical gates exit `0`, minor/medium reservations documented. |
| **`FAIL`** | Any dimension `< 3.0 / 5`, any mechanical gate fails, or any major hallucination / withheld-outcome leakage occurs. |

## PR Summary Snippet

```markdown
| Suite | Harness | Model | Verdict | Key Metrics |
|---|---|---|---|---|
| `extract-rfp` | `<harness>` | `<model>` | `PASS` / `PASS WITH RESERVATIONS` / `FAIL` | USFS: `<I>/<B>/<H>`, `0` warn, `<N>` blanks; W3C: `<I>/<B>/<H>`, `0` warn, `<N>` blanks; cold-trigger: `yes/no`; wasted playbooks: `0` |
```
