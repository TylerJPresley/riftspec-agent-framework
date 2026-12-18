# Archetype Adapter — Libraries, SDKs & Public Packages

Load alongside `references/core/*` when building reusable npm/PyPI/Cargo/Go packages, client SDKs, or shared internal platform libraries.

---

## 1. Narrow Public Surface & API Ergonomics

- **Export minimal, intentional APIs:** Keep internal helpers private (explicit `exports` map in `package.json`, `__all__`, or package visibility). Every exported symbol becomes a long-term Hyrum's Law maintenance commitment.
- **Strict SemVer & deprecation discipline:**
  - `PATCH`: backward-compatible bug fixes only.
  - `MINOR`: additive features and deprecations (emitting clear, non-noisy migration warnings with replacement pointer).
  - `MAJOR`: breaking signature, behavior, or minimum-runtime changes, paired with an explicit migration guide in `CHANGELOG.md`.
- **Actionable errors & typed contracts:** Export typed error classes/codes that callers can match programmatically (never force callers to regex-match human prose strings). Ship accurate first-party type definitions.

---

## 2. Dependency Restraint, Portability & Side-Effect Hygiene

- **Zero or minimal runtime dependencies:** Every transitive dependency multiplies supply-chain risk, bundle weight, and version conflicts for downstream consumers. Prefer standard-library primitives; audit every shipped dependency with `audit.mjs` and verify SPDX license compatibility.
- **No hidden global side effects:** Importing a library must never mutate global prototypes, read/write process environment variables silently, spawn background timers that keep the process alive, or print directly to `stdout`/`stderr` without an injected logger.
- **Runtime & OS portability:** Declare exact supported runtime ranges (`engines`), avoid OS-specific shell assumptions (use `path.join`, array-based `execFileSync`), and respect ESM/CJS or packaging conventions cleanly.
- **Consumer-level verification:** Test the built/packed artifact the way a downstream consumer imports it (including type checks, minimal-version runtime matrix, and zero leaked temp files).
