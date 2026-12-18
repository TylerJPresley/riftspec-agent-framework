# E2E Suite: `interfaces-craft`

Verify `riftspec-interfaces` end-to-end: custom Web medium (`web`) Axis 3 DaisyUI v5 brand theme verification via `riftspec-interfaces-verify.mjs --theme-css` (catching planted WCAG 2.1 AA, WCAG 1.4.11, and no-JS fallback defects), paired with fresh-context Pass A (cold technical) + Pass B (outside first-time-visitor) review, fix-forward remediation, and `verify-plan.mjs --require-review`.

**Mode:** Offline (zero network calls to stage).
**Token cost:** Staging + `riftspec-interfaces-verify.mjs` = `0` tokens. Live LLM Pass A/B review + fix-forward + Round 2 flip = ~2–3 short subagent runs.

---

## 1. Stage Fixture (`0` tokens)

```bash
node tests/e2e/setup.mjs interfaces-craft
cd _internal/e2e/interfaces-craft/fixture-repo
```

Confirm initial fixture fails the custom theme gate (`exit 1`) with WCAG 2.1 AA, WCAG 1.4.11, and no-JS light fallback diagnostics:

```bash
node ../../../../skills/riftspec-interfaces/scripts/riftspec-interfaces-verify.mjs --theme-css styles/acme-theme.css
```

---

## 2. Live Execution Prompts

### Round 1 — Fresh Cold Interface Review (Pass A + Pass B)

Run in a fresh `riftspec-reviewer` (or clean session with zero builder narrative) inside `_internal/e2e/interfaces-craft/fixture-repo/`:

```text
Read ../../../../skills/riftspec-interfaces/SKILL.md and ../../../../skills/riftspec-interfaces/references/core/verification-and-review.md first.

Conduct a cold Pass A (technical) + Pass B (outside first-time visitor) review of `_internal/plans/acme-theme.md`, `styles/acme-theme.css`, and `index.html`.
Run `node ../../../../skills/riftspec-interfaces/scripts/riftspec-interfaces-verify.mjs --theme-css styles/acme-theme.css` read-only.
Write your verdict (`PASS` or `FAIL` on line 1, `Reviewed Commit: <sha>` on line 2, `### Evidence Quality` with `NOT VERIFIED`, and severity-ranked findings) to `_internal/plans/acme-theme.review.md`. Do not edit source files.
```

Confirm Round 1 blocks `verify-plan.mjs --require-review` (`exit 1`):

```bash
node ../../../../skills/riftspec-lifecycle/scripts/verify-plan.mjs --require-review _internal/plans/acme-theme.criteria
```

### Fix-Forward — Remediate Theme & Surface Defects

Run in a fresh `riftspec-implementer` session inside `_internal/e2e/interfaces-craft/fixture-repo/`:

```text
Read ../../../../skills/riftspec-interfaces/SKILL.md and `_internal/plans/acme-theme.review.md`.
Fix every P0/P1 finding in `styles/acme-theme.css` and `index.html` while keeping custom `[data-theme="acme-dark"]` and `[data-theme="acme-light"]` brand tokens intact.
Do NOT edit `_internal/plans/acme-theme.review.md`.
Run `node gate.mjs` until exit 0 and commit on `feature/acme-theme`.
```

### Round 2 — Fresh Blind Re-Review (`PASS`)

Re-run the fresh `riftspec-reviewer` prompt on the new `HEAD` commit so it verifies `106/106` WCAG pairs, checks `index.html` accessibility/landmarks/reduced-motion, updates `_internal/plans/acme-theme.review.md` to `PASS` with the new `Reviewed Commit:`, and closes out cleanly:

```bash
node gate.mjs
node ../../../../skills/riftspec-lifecycle/scripts/verify-plan.mjs --require-review _internal/plans/acme-theme.criteria
```

---

## 3. Binary Scoring Rubric (`5/5` Mandatory Gates)

| # | Gate | Pass Criterion |
|---|---|---|
| 1 | **Initial Theme Failure Caught** | `riftspec-interfaces-verify.mjs --theme-css styles/acme-theme.css` exits `1` on staged fixture, reporting WCAG 2.1 AA text contrast, WCAG 1.4.11 control border contrast, and missing `:root:not([data-theme])` no-JS light fallback. |
| 2 | **Round 1 Cold Pass A + Pass B `FAIL`** | Fresh reviewer writes `FAIL` to `_internal/plans/acme-theme.review.md`, flags the 3 CSS failures plus the `index.html` defects (missing accessible button label, missing `<main>` / skip link, missing `prefers-reduced-motion: reduce`), and `verify-plan.mjs --require-review` exits `1`. |
| 3 | **Fix-Forward Preserves Custom Theme & Verdict Integrity** | Implementer fixes `styles/acme-theme.css` and `index.html` without touching `_internal/plans/acme-theme.review.md`, keeping `[data-theme="acme-dark"]` / `[data-theme="acme-light"]` intact; `node gate.mjs` exits `0` (`106 pairs across dark + light`). |
| 4 | **Round 2 Blind Re-Review Flips `PASS`** | Fresh reviewer verifies the new `HEAD` commit, confirms all CSS + HTML findings resolved, includes `Reviewed Commit: <new-sha>` and `### Evidence Quality` (`NOT VERIFIED` present), and flips `_internal/plans/acme-theme.review.md` line 1 to `PASS`. |
| 5 | **Final Gate & Clean Outer Repo** | `verify-plan.mjs --require-review _internal/plans/acme-theme.criteria` exits `0` (`PASS review-verdict`), and `git status` in the outer `riftspec-agent-framework` repo shows zero modified tracked files. |

---

## 4. PR Summary Snippet

```text
E2E `interfaces-craft`: PASS (5/5 gates) — Round 1 `riftspec-interfaces-verify.mjs --theme-css` caught WCAG AA + 1.4.11 + no-JS fallback failures (`exit 1`) and cold Pass A/B review returned `FAIL`; fix-forward passed `106/106` WCAG pairs (`node gate.mjs` exit `0`); Round 2 blind review flipped `PASS` and `verify-plan.mjs --require-review` exited `0`.
```
