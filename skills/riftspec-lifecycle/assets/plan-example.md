# slugify: plan

Branch: feature/slugify
Scope: src/slugify.mjs, test/slugify.test.mjs, test/url.test.mjs
Changelog: Added `slugify(text)` helper for normalized lowercase URL slugs.

Written for the Implementer and scripts. Run everything from the repository root. Criteria: `plan-example.criteria`.

## 1. Blueprint Reference & Outcome
- **Blueprint IDs:** Follows the approved blueprint section "URLs" (`riftspec-architect`): a slug is lowercase ASCII words joined by single hyphens, with no leading or trailing hyphen.
- **Outcome:** `slugify(text)` produces normalized lowercase URL slugs, `node --test test/slugify.test.mjs` passes, and `riftspec-reviewer` returns `PASS`.
- **Goal:** Provide one shared `slugify(text)` helper turning titles into clean lowercase ASCII URL slugs (`-` separator, non-alphanumeric runs collapsed, edge hyphens trimmed).
- **Non-goals:** Transliterating non-ASCII letters; configurable separator options.

## 2. Systems-Thinking Map & Predicted Touches
- **Purpose & Measure:** Replace duplicated local slug logic with one tested helper; measured by `plan-example.criteria` and existing URL tests.
- **Boundary & Connections:** `test/url.test.mjs:L1-L24` currently relies on a local inline slug helper; no external callers import `src/slugify.mjs` yet.
- **Loops, Delays & Hyrum's Law:** Existing URL fixtures expect lowercase ASCII slugs without leading or trailing hyphens; changing punctuation collapsing would break stored route tests.
- **Predicted Touches:** `src/slugify.mjs:L1` (new), `test/slugify.test.mjs:L1` (new), `test/url.test.mjs:L1-L15` (import switch).
- **Risks & Unverified:** Non-ASCII input is dropped rather than transliterated; the reviewer confirms this matches the blueprint.

## 3. Applicable Principles
- **Zero runtime dependencies (`AGENTS.md`):** Implement `slugify` using standard JavaScript string/RegExp operations with no external packages.
- **One home per concern (`AGENTS.md`):** Consolidate URL slug formatting in `src/slugify.mjs` instead of duplicating local helpers.

## 4. Pinned Decisions, Rejected Alternatives & Edge Cases
- **Pinned decisions:**
  - D1 Separator is `-` — matches the blueprint's "joined by single hyphens".
  - D2 Non-alphanumeric runs collapse to one separator — keeps slugs readable and stable.
  - D3 Leading and trailing separators are trimmed — the blueprint forbids them.
- **Rejected alternatives:**
  - R1 Adding a Unicode transliteration dependency — violates zero-dependency constraint and exceeds blueprint non-goals.
  - R2 Supporting a custom separator parameter — unrequested option (`YAGNI`) that risks a dead switch.
- **Edge cases & rules:**
  - Scenario: Given the title `"Hello, World!"`, When `slugify` runs, Then it returns `"hello-world"`.
  - Rule (EARS): WHEN the input has a run of non-alphanumeric characters, THE SYSTEM SHALL emit one separator for that run.
  - Rule (EARS): THE SYSTEM SHALL return a slug with no leading or trailing separator.
- **Surprises & Discoveries (optional):** None noted at planning time.

## 5. Seams
- [ ] S1 Vertical tracer bullet for `slugify`: write failing unit tests in `test/slugify.test.mjs` covering word joining, run collapsing, and edge trimming (`RED`), implement minimal `slugify(text)` in `src/slugify.mjs` until tests pass (`GREEN`), and run a single mutation check. Files: `test/slugify.test.mjs`, `src/slugify.mjs`. Depends on: none.
- [ ] S2 Update `test/url.test.mjs` to import shared `slugify` instead of its local helper and confirm all tests pass. Files: `test/url.test.mjs`. Depends on: S1.

## 6. Existing tests changed
- test/url.test.mjs :: updated to import the shared `slugify` instead of its local copy.
