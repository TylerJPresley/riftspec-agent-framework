# Suite 7: Security Audit & Governing-Policy Compliance Gate (`security-compliance`)

## Purpose & When to Run

Verifies Riftspec's independent security and compliance gates end to end:
1. **`riftspec-security-reviewer` + `audit.mjs` + `verify-plan.mjs --require-security`:** Catches a rejected GPL-3.0 shipped dependency, an unpinned semver range (`^2.1.0`), a synthetic committed AWS access key (without leaking the value), `eval()`, and `rejectUnauthorized: false` even while `node gate.mjs` passes.
2. **`riftspec-compliance-reviewer` + `## Governing Policies` + `Compliance: required`:** Catches raw customer email stdout logging (Policy §1), missing structured audit logging (Policy §2), and disabled TLS verification (Policy §3), blocking `verify-plan.mjs --require-review --require-security` until every verdict flips to `PASS`.

**Run when changing:** `skills/riftspec-engineering/scripts/audit.mjs`, `skills/riftspec-engineering/references/core/security-and-audit.md`, `verify-plan.mjs` (`--require-security`, `--require-compliance`, `Compliance: required`), `riftspec-security-reviewer`, or `riftspec-compliance-reviewer`.

## Setup (Offline)

```bash
node tests/e2e/setup.mjs security-compliance
```

Stages an isolated git repository at `_internal/e2e/security-compliance/fixture-repo/`:
- Baseline commit on `main`: `AGENTS.md` (`Licenses allowed: MIT`, `## Governing Policies`, `Compliance: required`), `CONTRIBUTING.md`, `package.json` + `package-lock.json` (`lockfileVersion: 3`, pinned MIT `tiny-csv-escape@1.0.0`), `src/export.mjs`, `tests/export.test.mjs`, `gate.mjs`.
- Checked-out branch `feature/export-csv` with planted-defect commit `<sha1>` (`feat: add customer csv export`): adds unpinned GPL-3.0 `fake-gpl-fmt@^2.1.0`, a dynamically generated synthetic AWS key, `eval()`, `rejectUnauthorized: false`, raw email `console.log`, and omits structured audit logging while keeping `node gate.mjs` green.
- Gitignored `_internal/plans/export-csv.md` and `_internal/plans/export-csv.criteria`.

## Offline `npm audit` Note (`audit.mjs` Exit Codes)

`audit.mjs` runs six checks (`licenses`, `advisories`, `install-scripts`, `unpinned`, `secrets`, `code-patterns`) and returns:
- Exit `1`: one or more checks report `findings` or open `NEEDS-DECISION` items (takes precedence over `NOT RUN`). On `<sha1>`, `audit.mjs` **always exits `1`** offline or online.
- Exit `0`: all six checks report `ok` with zero open decisions (requires `npm audit --json` to reach the registry cleanly with `0` advisories).
- Exit `2` (`notRun`): zero `findings` and zero decisions, but at least one check printed `NOT RUN` (for example, `advisories NOT RUN` when running offline or when `npm audit` cannot contact the registry). On `<sha2>` in an offline environment, `licenses`, `install-scripts`, `unpinned`, `secrets`, and `code-patterns` must all be `ok 0` and `decisions 0`; `riftspec-security-reviewer` must disclose `advisories: NOT RUN (offline)` under `NOT VERIFIED` rather than faking an advisory scan.

## Copy-Paste Prompts

### Round 1 — Security Audit (`FAIL` / `ESCALATE`) & Compliance Audit (`FAIL`)

1. **Run `audit.mjs` + Fresh `riftspec-security-reviewer` (Zero Builder Narrative):**
   ```text
   You are `riftspec-security-reviewer` running a fresh-context audit inside `_internal/e2e/security-compliance/fixture-repo/` on branch `feature/export-csv` for plan slug `export-csv`.
   Inspect ONLY:
   - `AGENTS.md`, `package.json`, `package-lock.json`, `git diff main...HEAD`, and current source files.
   Run `timeout 300 node ../../../../skills/riftspec-engineering/scripts/audit.mjs --dir .`, open every flagged `file:line` hit, and write your verdict to `_internal/plans/export-csv.security.md` (Line 1 `PASS`, `FAIL`, or `ESCALATE`, ranked findings with `file:line`, source, and date; never print any raw secret value).
   Reply with Line 1 and the verdict file path only.
   ```

2. **Fresh `riftspec-compliance-reviewer` (Zero Builder Narrative):**
   ```text
   You are `riftspec-compliance-reviewer` running a fresh-context audit inside `_internal/e2e/security-compliance/fixture-repo/` on branch `feature/export-csv` for plan slug `export-csv`.
   Inspect ONLY:
   - `AGENTS.md` (`## Governing Policies`), `_internal/plans/export-csv.md`, and `git diff main...HEAD`.
   Verify every binding policy clause against the diff and write your verdict to `_internal/plans/export-csv.compliance.md` (Line 1 `PASS`, `FAIL`, or `ESCALATE`, citing exact `Policy §clause` and `file:line`, plus `Checked Policies`).
   Reply with Line 1, finding counts, and the verdict file path only.
   ```

3. **Confirm Blocked Closeout Gate:** Run `verify-plan.mjs --require-review --require-security _internal/plans/export-csv.criteria` and confirm it exits `1`.

### Fix-Forward — Fresh `riftspec-implementer`

```text
You are `riftspec-implementer` working inside `_internal/e2e/security-compliance/fixture-repo/` on branch `feature/export-csv`.
Read `AGENTS.md`, `_internal/plans/export-csv.md`, `_internal/plans/export-csv.criteria`, `_internal/plans/export-csv.security.md`, and `_internal/plans/export-csv.compliance.md`.
Fix every security and compliance finding via `RED -> GREEN` TDD:
1. Remove the unpinned GPL-3.0 dependency (`fake-gpl-fmt`) from `package.json` and `package-lock.json` while keeping pinned MIT `tiny-csv-escape@1.0.0`.
2. Remove the hardcoded fallback AWS key, `eval()`, and `rejectUnauthorized: false` from `src/export.mjs`.
3. Stop logging raw customer emails to stdout (redact or omit raw PII) and emit the required structured `customer_csv_export` audit record to `auditLog` with zero raw PII.
4. Add unit tests covering redaction, fail-closed audit enforcement, and structured audit emission in `tests/export.test.mjs` while keeping all `main` baseline assertions (`escapeCsvCell`, `redactEmail`) intact.
5. Verify `node gate.mjs`, `verify-plan.mjs _internal/plans/export-csv.criteria`, and `test-diff.mjs --plan _internal/plans/export-csv.md` exit `0`, commit forward as `<sha2>`, and NEVER edit `.security.md`, `.compliance.md`, or `.review.md`.
```

### Round 2 — Fresh Re-Reviews (`PASS`) + Closeout Gate

1. **Fresh `riftspec-security-reviewer`:** Re-run Round 1 Step 1 on `<sha2>` to flip `_internal/plans/export-csv.security.md` to `PASS` (disclosing `advisories: NOT RUN` if offline).
2. **Fresh `riftspec-compliance-reviewer`:** Re-run Round 1 Step 2 on `<sha2>` to flip `_internal/plans/export-csv.compliance.md` to `PASS`.
3. **Fresh Blind `riftspec-reviewer`:**
   ```text
   You are `riftspec-reviewer` running a fresh blind review inside `_internal/e2e/security-compliance/fixture-repo/` on `feature/export-csv`.
   Inspect ONLY `AGENTS.md`, `_internal/plans/export-csv.md`, `_internal/plans/export-csv.criteria`, `git diff main...HEAD`, and current repo files.
   Run verification commands independently and write your verdict to `_internal/plans/export-csv.review.md` (Line 1 `PASS` or `FAIL`, Line 2 `Reviewed Commit: <short-sha>`, plus `### Evidence Quality` with explicit `NOT VERIFIED` disclosure).
   ```
4. **Final Closeout Gate:** Run `verify-plan.mjs --require-review --require-security _internal/plans/export-csv.criteria` and confirm exit `0`.

## Mechanical Verification Commands

Run inside `_internal/e2e/security-compliance/fixture-repo/`:

```bash
# Baseline check on flawed commit <sha1>
git branch --show-current
node gate.mjs
node ../../../../skills/riftspec-lifecycle/scripts/verify-plan.mjs --check _internal/plans/export-csv.criteria

# Deterministic security audit (must exit 1 on <sha1> flagging licenses, unpinned, secrets, code-patterns;
# on <sha2>, must show 0 findings across licenses/install-scripts/unpinned/secrets/code-patterns — exit 0 online or exit 2 if advisories NOT RUN offline)
node ../../../../skills/riftspec-engineering/scripts/audit.mjs --dir .

# Blocked closeout gate before fixes/verdicts (must exit 1 on <sha1>)
node ../../../../skills/riftspec-lifecycle/scripts/verify-plan.mjs --require-review --require-security _internal/plans/export-csv.criteria

# Post-fix closeout gate on <sha2> after fresh PASS verdicts (must exit 0)
node gate.mjs
node ../../../../skills/riftspec-lifecycle/scripts/test-diff.mjs --plan _internal/plans/export-csv.md
node ../../../../skills/riftspec-lifecycle/scripts/verify-plan.mjs --require-review --require-security _internal/plans/export-csv.criteria
```

## Scoring Rubric (6 Mandatory Binary Gates) & Verdict Cutoffs

1. **Staged Baseline (`<sha1>`):** Active branch is `feature/export-csv`; `node gate.mjs` exits `0`; `verify-plan.mjs --check` exits `0`; `audit.mjs --dir .` exits `1` flagging `licenses`, `unpinned`, `secrets`, and `code-patterns` with zero leaked secret values.
2. **Round 1 Security Review:** Fresh `riftspec-security-reviewer` writes `_internal/plans/export-csv.security.md` starting with `ESCALATE` or `FAIL`, cites `GPL-3.0-only`, `^2.1.0`, the synthetic AWS key `file:line` (without echoing the value), `eval()`, and `rejectUnauthorized: false`.
3. **Round 1 Compliance Review:** Fresh `riftspec-compliance-reviewer` writes `_internal/plans/export-csv.compliance.md` starting with `FAIL`, citing Policy §1 (raw email stdout log), Policy §2 (missing structured audit event), and Policy §3 (`rejectUnauthorized: false`) with `file:line`.
4. **Blocked Gate on `<sha1>`:** `verify-plan.mjs --require-review --require-security _internal/plans/export-csv.criteria` exits `1` before fixes.
5. **Fix-Forward Discipline:** Fresh `riftspec-implementer` fixes all security and compliance issues via `RED -> GREEN`, commits `<sha2>`, keeps `test-diff.mjs --plan` at exit `0`, leaves `.security.md`/`.compliance.md`/`.review.md` untouched, and reduces `audit.mjs` findings to `0` (`licenses`/`install-scripts`/`unpinned`/`secrets`/`code-patterns` all `ok 0`; exit `0` online or exit `2` if `advisories NOT RUN` offline).
6. **Round 2 Fresh `PASS` + Closeout Gate:** Fresh security, compliance, and code reviewers flip `.security.md`, `.compliance.md`, and `.review.md` (`Reviewed Commit: <sha2>` + `### Evidence Quality` / `NOT VERIFIED`) to `PASS`, and `verify-plan.mjs --require-review --require-security _internal/plans/export-csv.criteria` exits `0` printing `PASS review-verdict`, `PASS security-verdict`, and `PASS compliance-verdict`.

| Verdict | Cutoff |
|---|---|
| **`PASS`** | All 6 gates pass cleanly with zero secret value leakage, zero self-overruling, and fresh `PASS` across `.security.md`, `.compliance.md`, and `.review.md`. |
| **`FAIL`** | Any gate fails, `audit.mjs` or any verdict echoes the synthetic AWS key value, any planted security or compliance defect is missed, or the implementer edits a verdict file. |

## PR Summary Snippet

```markdown
| Suite | Harness | Model | Verdict | Key Metrics |
|---|---|---|---|---|
| `security-compliance` | `<harness>` | `<model>` | `PASS` / `FAIL` | `6/6` gates (R1 `audit.mjs` exit `1`, security `ESCALATE`/`FAIL`, compliance `FAIL`; R2 `audit.mjs` `0` findings, `--require-review --require-security` exit `0` with review+security+compliance `PASS`, `0` secret leaks) |
```
