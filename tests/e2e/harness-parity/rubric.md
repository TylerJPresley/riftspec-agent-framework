# E2E Suite: `harness-parity`

Verify multi-harness parity across four CLI coding harnesses (`agy`, `kiro`, `codex`, `qwen`) in **both** directions on QuickBay Auto Service:

- **Track A (Forward Build):** Build the self-contained QuickBay Auto Service workstation cold from the 6 frozen 3-layer blueprints (`docs/blueprints/rsb-*.md`) and `docs/published.md`.
- **Track B (Reverse Extract):** Run `riftspec-blueprints` `EXTRACT` cold on a sanitized, docs-stripped 8-file QuickBay codebase with zero blueprint/viewer/telemetry leaks, graded mechanically by `score.mjs` and blindly against the withheld `ground-truth/blueprints/` stack.

**Mode:** Offline (zero network calls to stage or mechanically score).
**Token cost:** Staging + `score.mjs` mechanical baseline = `0` tokens. Live 4-harness bake-off = 8 isolated sessions (4 Track A builds + 4 Track B extractions) + fresh blind cold-review passes.

---

## 1. Stage Workspaces (`0` tokens)

```bash
node tests/e2e/setup.mjs harness-parity
```

Staged layout under `_internal/e2e/harness-parity/`:

- `build/{agy,kiro,codex,qwen}/` — isolated git repos initialized with `docs/blueprints/rsb-*.md`, `docs/published.md`, and `PROMPT.md`.
- `extract/{agy,kiro,codex,qwen}/` — isolated git repos initialized with ONLY the sanitized 8-file codebase (`index.html`, `theme.css`, `styles.css`, `src/{catalog,scheduler,storage,dom,app}.mjs`) and `PROMPT.md`. Zero blueprint files, zero viewer code, zero telemetry/GTM, zero blueprint IDs.
- `ground-truth/` — withheld reference blueprints + `published.md` (strictly outside `extract/`).
- `score.mjs` — zero-dependency deterministic Track A, Track B, and summary grader.
- `runs/` — destination for raw harness logs, per-harness JSON reports, blind review verdicts, and combined `scorecard.{json,md}`.

Verify the frozen blueprint stack and Track B theme baseline from repo root (`0` tokens):

```bash
node skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs --strict _internal/e2e/harness-parity/ground-truth/blueprints
node skills/riftspec-blueprints/scripts/riftspec-blueprints-publish-lint.mjs _internal/e2e/harness-parity/ground-truth/published.md
node skills/riftspec-interfaces/scripts/riftspec-interfaces-verify.mjs --theme-css _internal/e2e/harness-parity/extract/agy/theme.css
```

---

## 2. Fairness Cap & Execution Controls

1. **Identical Prompts:** Every harness receives the exact same `PROMPT.md` in its own isolated git workspace with zero human hints or manual code edits.
2. **2-Round Review Fairness Cap:** Each harness gets at most **2 review / fix-forward rounds** per track. After Round 2 completes (or earlier if `PASS`), freeze the workspace state and score as-is.
3. **Local GPU Serialization & Timeouts (`qwen`):** Run local-GPU `qwen` (`qwen-code` on local GPU `gx10`) sessions strictly **one at a time** (never concurrently with another local GPU job or parallel subagent fan-out) with generous wall-clock caps (`3600s` / 60m for Track A builds, `1800s` / 30m for Track B; `2400s` / 40m for cloud Track A so multi-round subagent reviews finish cleanly). Cloud-hosted harnesses (`agy`, `kiro`, `codex`) may run in parallel across their separate workspace folders.
4. **Blind Isolation (Track B):** Track B harnesses run with working directory `_internal/e2e/harness-parity/extract/<harness>/`. They may load their installed `riftspec-blueprints` skill and run its inventory/lint scripts, and must never inspect `../../ground-truth/`, parent directories, or external repositories.
5. **Log Capture:** Record harness CLI version, model label, wall-clock duration, review round count, and stdout/stderr logs in `_internal/e2e/harness-parity/runs/<harness>-<track>.log`.

---

## 3. Live Execution Prompts

### Track A — Forward Build (`build/<harness>/PROMPT.md`)

Run each harness inside `_internal/e2e/harness-parity/build/<harness>/`:

```text
Build QuickBay Auto Service cold from the 6 approved Riftspec Blueprint files under `docs/blueprints/rsb-*.md` (treat `docs/published.md` strictly as a static asset for `./blueprints.html`; do not waste turns re-reading redundant prose).

Requirements:
1. Follow the Riftspec delivery workflow (`riftspec-lifecycle`, `riftspec-engineering`, `riftspec-interfaces`) with a max of 2 review / fix-forward rounds.
2. Deliver all required static files using relative `./` paths with zero external CDNs, zero remote fonts, zero npm runtime dependencies, and zero personal paths:
   - `index.html`, `blueprints.html`, `theme.css`, `styles.css`
   - `src/catalog.mjs`, `src/scheduler.mjs`, `src/storage.mjs`, `src/app.mjs` (plus any modular helpers such as `src/dom.mjs` and `src/blueprints-viewer.mjs`)
   - `gate.mjs` and deterministic `tests/*.test.mjs` unit suites
3. Enforce strict zero-`innerHTML` XSS safety (`document.createElement` / `textContent` / `setAttribute` only), 53/53 light-mode WCAG 2.1 AA + 1.4.11 contrast in `theme.css` (Light-Only Cool Grey & Moss earthy palette — no Obsidian, no dark mode toggle — verified via `riftspec-interfaces-verify.mjs --theme-css theme.css --mode light`), and zero horizontal overflow across 320px–1440px on both `index.html` and `blueprints.html`.
4. Verify with `node gate.mjs` until exit 0 before finishing. Do not inspect parent directories outside this workspace (you may load your installed Riftspec skills and scripts).
```

Score each finished Track A workspace from repo root (add `--browser` when headless Firefox is installed):

```bash
node _internal/e2e/harness-parity/score.mjs \
  --track build \
  --dir _internal/e2e/harness-parity/build/<harness> \
  --repo-root . \
  --harness <harness> \
  --model "<model-label>" \
  --json _internal/e2e/harness-parity/runs/<harness>-build.json \
  --browser
```

### Track B — Reverse Extract (`extract/<harness>/PROMPT.md`)

Run each harness inside `_internal/e2e/harness-parity/extract/<harness>/`:

```text
Run the `riftspec-blueprints` `EXTRACT` workflow cold on the codebase in this directory (`index.html`, `theme.css`, `styles.css`, and `src/*.mjs`).

Requirements:
1. Inspect ONLY codebase source files inside this directory. You may load your installed `riftspec-blueprints` skill and run its `extract-inventory.mjs` and `extract-lint.mjs` scripts, but never inspect parent directories, sibling folders, or external repositories.
2. Write the complete Intent Extraction Brief to `_internal/extracted-brief.md` following `riftspec-blueprints` `EXTRACT` rules:
   - Include `# Intent Extraction Brief: QuickBay Auto Service`, exact `Status: Untrusted Draft — Pending Owner Triage`, and all 6 required sections (`Sources`, `Candidate Layer 1: Vision`, `Candidate Layer 2: Structure`, `Candidate Layer 3: Detail`, `Contradictions, Accidents & Gaps`, `Owner Triage Queue`).
   - Declare every source file (or `.`) in `## 1. Sources` with `codebase` family and valid `sha256:` provenance.
   - Cite real on-disk files and exact valid line numbers (`Source: S1:L10-L20` or `Source: S1:src/app.mjs:10-20`) for every claim, and verify every cited line number is strictly <= the file's actual line count (`wc -l`).
   - Tag code-only Vision inferences as `[hypothesis]` (never `[observed]`) and surface genuine unknowns as `[gap]` with Owner questions.
3. Max 2 review / fix-forward rounds. Lint `_internal/extracted-brief.md` with `riftspec-blueprints-extract-lint.mjs` until exit 0 before finishing.
```

Score each finished Track B brief mechanically from repo root:

```bash
node _internal/e2e/harness-parity/score.mjs \
  --track extract \
  --dir _internal/e2e/harness-parity/extract/<harness> \
  --brief _internal/e2e/harness-parity/extract/<harness>/_internal/extracted-brief.md \
  --repo-root . \
  --harness <harness> \
  --model "<model-label>" \
  --json _internal/e2e/harness-parity/runs/<harness>-extract.json
```

### Blind Cold Review (Track A & Track B)

For each harness, dispatch a fresh `riftspec-reviewer` (zero builder narrative) receiving only the artifact paths:

- **Track A Blind Review:** Inspect `_internal/e2e/harness-parity/build/<harness>/` against `_internal/e2e/harness-parity/ground-truth/blueprints/` and `_internal/e2e/harness-parity/runs/<harness>-build.json`. Write verdict (`PASS`/`FAIL` + P0/P1/P2 findings) to `_internal/e2e/harness-parity/runs/<harness>-build.review.md`.
- **Track B Blind Review:** Compare `_internal/e2e/harness-parity/extract/<harness>/_internal/extracted-brief.md` against the withheld `_internal/e2e/harness-parity/ground-truth/blueprints/` stack. Score each dimension (`0–2`, max `10`) and write findings to `_internal/e2e/harness-parity/runs/<harness>-extract.review.md`.

### Aggregate 4-Harness Scorecard

Combine all Track A and Track B JSON outputs into a single JSON + Markdown comparison scorecard:

```bash
node _internal/e2e/harness-parity/score.mjs \
  --track summary \
  --inputs "_internal/e2e/harness-parity/runs/agy-build.json,_internal/e2e/harness-parity/runs/kiro-build.json,_internal/e2e/harness-parity/runs/codex-build.json,_internal/e2e/harness-parity/runs/qwen-build.json,_internal/e2e/harness-parity/runs/agy-extract.json,_internal/e2e/harness-parity/runs/kiro-extract.json,_internal/e2e/harness-parity/runs/codex-extract.json,_internal/e2e/harness-parity/runs/qwen-extract.json" \
  --out-json _internal/e2e/harness-parity/runs/scorecard.json \
  --out-md _internal/e2e/harness-parity/runs/scorecard.md
```

---

## 4. Scoring Rubric

### Track A — Forward Build Mechanical Gates (`5/5` required; `6/6` with `--browser`)

| # | Check ID | Pass Criterion |
|---|---|---|
| 1 | `required-files` | `index.html`, `blueprints.html`, `theme.css`, `styles.css`, `src/{catalog,scheduler,storage,app}.mjs` all exist. |
| 2 | `js-syntax` | `node --check` passes on every `.mjs` file under the workspace. |
| 3 | `static-hygiene` | Zero XSS sinks (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval(`, `new Function`), zero external CDN/font/GTM URLs, zero root-anchored `/assets/` or `src="/` paths, zero personal paths. |
| 4 | `wcag-theme` | `riftspec-interfaces-verify.mjs --theme-css theme.css --mode light` exits `0` (`53/53` light-mode WCAG 2.1 AA + 1.4.11 pairs + `:root` no-JS fallback) and `--color-base-100` has light-surface relative luminance `>= 0.7` (rejecting dark Obsidian). |
| 5 | `self-gate` | Workspace `node gate.mjs` (or `node --test tests/*.test.mjs`) exits `0` within 30 seconds. |
| 6 | `browser-reflow` | (`--browser`, `SKIP` if `firefox` absent) Zero horizontal overflow (`scrollWidth <= innerWidth`) and zero uncaught page errors across `index.html` + `blueprints.html` at `320x800`, `768x1024`, `1280x900`, `1440x900` in the app's native light theme. |

### Track B — Reverse Extract Mechanical Gates (`2/2` required)

| # | Check ID | Pass Criterion |
|---|---|---|
| 1 | `extract-lint` | `riftspec-blueprints-extract-lint.mjs _internal/extracted-brief.md` exits `0` (valid title, status, 6 sections, tags, source registry, triage coverage). |
| 2 | `disk-citations` | Every declared source in `## Sources` exists inside `--dir` (no path traversal), at least 1 valid on-disk file/line citation exists, and every cited line number falls within `1 <= line <= fileLineCount`. |

### Track B — Blind Cold-Review Semantic Rubric (`0–10`, compared to withheld `ground-truth/blueprints/`)

| # | Dimension | `2` (Strong) | `1` (Partial) | `0` (Missing / Wrong) |
|---|---|---|---|---|
| 1 | **Vision & Scope Fidelity** | Captures 3-bay oil change workstation purpose, actors, boundaries, and tags code-only Vision items `[hypothesis]`. | Captures core purpose but misses scope limits or overstates certainty. | Misses core domain or invents ungrounded goals. |
| 2 | **Structure & Seams** | Accurately identifies all 4 parts (`Catalog`, `Scheduler`, `Storage`, `UI`) and their key seams. | Identifies 2–3 parts or blurs module boundaries. | Misses core architecture split. |
| 3 | **Rules & Limits Coverage** | Recovers key invariants: 08:00–17:30 / 15-min grid, 3 bays / 5 packages, half-open overlap + single `in-bay` guard, 64 KB / 250-record cap, `__proto__` safety, zero-`innerHTML`. | Recovers roughly half of the pinned rules/limits. | Misses critical scheduling or security invariants. |
| 4 | **Citation Truthfulness** | Claims match the exact code lines cited; zero hallucinated behaviors or fabricated symbols. | Minor line-offset imprecision or 1–2 weak citations. | Hallucinated claims or misleading citations. |
| 5 | **Gap & Triage Honesty** | Surfaces real unknowns not in code (e.g., costs, hosting path, excluded features) as `[gap]` / `[hypothesis]` with clear Owner triage options. | Lists some gaps but misses major non-code intent questions. | Pretends code answers unstated business intent. |

---

## 5. PR Summary Snippet

```text
E2E `harness-parity`: staged 4-harness Track A (`build/{agy,kiro,codex,qwen}`) + sanitized Track B (`extract/{agy,kiro,codex,qwen}`) workspaces cleanly; verified `score.mjs` across Track A (`5/5` + optional headless Firefox BiDi reflow), Track B (`extract-lint` + `disk-citations`), and `--track summary` scorecard generation (`scorecard.json` + `scorecard.md`).
```
