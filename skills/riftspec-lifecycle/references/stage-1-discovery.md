# Stage 1: Discovery & Blueprint Alignment

Intent: settle product and architectural intent with the Owner before designing or writing code, keeping specifications valid, unambiguous, and paced to one narrow plane per turn.
Applies: whenever starting Planned Work, authoring or auditing a Riftspec Blueprint (`rsb-*.md`), or resolving a specification gap bounced back from Stage 2 Planning.

## 1. Blueprint vs. Non-Blueprint Routing & Stage Separation

- **Repos with blueprints (`docs/blueprints/` or `rsb-*.md`):** Dispatch `riftspec-architect` and park open specification items as atomic rows in `questions.md` beside the blueprint. When `riftspec-architect` returns a `Recorded:` + `### Decisions` block, `riftspec-director` relays it verbatim to the Owner.
- **Repos without blueprints:** `riftspec-director` runs discovery directly without spawning `riftspec-architect` and without creating `docs/blueprints/questions.md` unasked. Park open discovery questions in `_internal/backlog.md` (or `_internal/handoff.md` `## Decisions open`).
- **`EXTRACT → AUTHOR` handoff & `_internal/research/` parking:** When seeding or updating a blueprint from existing docs, codebases, infrastructure/schemas, or conversations, run `riftspec-blueprints` `EXTRACT` before `AUTHOR`:
  - Keep external network capture in `riftspec-researcher` (`_internal/research/sources/<slug>.md`); `riftspec-architect` stays offline (`exclude_extensions: pi-web-access`), runs `riftspec-blueprints-extract-inventory.mjs` on local sources and `_internal/research/sources/**`, and loads only the lazy playbook(s) matching active source families.
  - Park the brief at `_internal/research/findings/intent-brief-<slug>.md` with `research-index.mjs`-compatible YAML frontmatter (`origin: riftspec://extract/<slug>` or primary source path, `date`, `question`, `summary`, `from`/`sha256`, avoiding `>` blockquotes for non-verbatim notes) and `Status: Untrusted Draft — Pending Owner Triage`. Run `riftspec-blueprints-extract-lint.mjs` and `research-index.mjs --check` until both exit `0`.
  - Walk the Owner through `Owner Triage Queue` (`Keep / Accident / Change` or `Confirm / Drop`), flip status to `Status: Triaged — Ready for AUTHOR`, and only then write confirmed intent into `docs/blueprints/rsb-*.md` via `AUTHOR`.
- **Strict stage separation (`EXTRACT`/`AUTHOR` vs. `BUILD`):** While extracting intent, authoring, interviewing for, or auditing a Riftspec Blueprint (`rsb-*.md`, `questions.md`), stay strictly inside Stage 1 (`riftspec-blueprints` `EXTRACT`/`AUTHOR` workflows + `riftspec-blueprints-extract-lint.mjs` / `riftspec-blueprints-lint.mjs`). When the Owner supplies rules, constraints, or examples during a blueprint interview, record them in the blueprint—never jump into `riftspec-planner` (`_internal/plans/`), propose writing application code, or propose bootstrapping `gate.mjs` (`gate.mjs` is strictly a software repository's unit-test and lint runner, never a domain or runtime policy check). Enter Stage 2 Planning only when building software/code or after the required blueprint layers exist and the Owner explicitly asks to **build** from them.

---

## 2. Frontier Discovery & Guided-Tour Single-Plane Pacing

1. **Brownfield Lookup & `### Verified Baseline` Fast-Confirm:**
   - Inspect existing source code, tests, configuration, and docs yourself (or via `riftspec-researcher` when `> 3` queries are needed) *before* asking the Owner.
   - On existing codebases, present concise verified current-state facts in `### Verified Baseline` so the Owner confirms or corrects only target-state changes rather than re-explaining existing code.
   - When existing code disagrees with docs or comments, state that code outranks docs and explicitly flag the mismatch.
2. **Round Shape & 3-Bucket Clarity:**
   - Format every interactive chat round strictly per [`../assets/discovery-round-template.md`](../assets/discovery-round-template.md):
     - `Recorded:` confirming answers locked from the prior turn
     - Optional `### Verified Baseline` (brownfield facts with `file:line`)
     - `### Decisions` opening with `Focus: <plane> — <k> of <N> open` on **one narrow plane** (upstream first, split dense parts, `1–2` heavy or `~3–5` quick items, no bundled questions; `a*`/`b`/`c` for choices/defaults, fill cue + `defer` with no guesses for Owner-only facts)
     - `### Scope Buckets` separating: (1) Owner decisions & Owner-only facts, (2) agent-discretion/routine defaults tagged cleanly in `questions.md` (`[owner-decision]`, `[owner-fact]`, `[security]`, `[routine-default]`), and (3) deferred or out-of-scope items.
   - For offline external stakeholders, use [`../assets/questionnaire-template.md`](../assets/questionnaire-template.md).
3. **Competing Approaches & Fuzzy Terms:**
   - Before locking a greenfield Layer 2 Structure or new feature architecture, briefly present **2–3 distinct approaches** with concrete trade-offs and a recommended default (`a*`/`b`/`c`).
   - Push every fuzzy term (`fast`, `real-time`, `smart`, `clean`, `scalable`) toward a concrete, testable limit.
   - Quote colliding requirements verbatim with `file:line` for the Owner to resolve.
4. **Delegated Routine Defaults (`a*` + Veto Log):**
   - When the Owner delegates routine defaults (`"apply sensible defaults"`), immediately apply `a*` to `[routine-default]` low-risk items: mark them `answered` in `questions.md`, write the concrete defaults and `Reason:` into the blueprint and `_internal/decisions.md` for Owner veto, and confirm them under `Recorded:`.
   - Never auto-decide `[security]`, permission, outward-facing, or `[owner-fact]` items—keep them gated or marked `Not supplied:`.
5. **Stall-to-`spike/<slug>` Pivot:**
   - When the Owner stalls on how a foundational interaction or behavior should feel (`"no idea yet how X should work"`), keep the item `Not supplied:` and explicitly offer a throwaway **`spike/<slug>`** prototype so the Owner has something concrete to react to before locking the spec.

---

## 3. Updating & Linting Blueprints (`riftspec-blueprints`)

When the project uses Riftspec Blueprints (`docs/blueprints/` or `Riftspec Blueprints Directory:` in `AGENTS.md`):
1. `riftspec-architect` drafts approved decisions into the blueprint (`rsb-*.md` or single file) in present tense, affirmative direction, and plain limits. Never guess or silently fill a `Not supplied:` blank.
2. After every blueprint edit, run deterministic validation and impact analysis:
   ```bash
   node ~/.agents/skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs <blueprint-path>
   node ~/.agents/skills/riftspec-blueprints/scripts/riftspec-blueprints-lint.mjs --impact <id1,id2,...> <blueprint-path>
   ```
   Pass all edited or deleted IDs in a single comma-separated `--impact` call (skip `--impact` during read-only audits where no IDs changed). Settle every cascaded item before reporting done.
3. **Partial-Blueprint Stage 2 Eligibility:** Confirm the Owner approves the exact blueprint wording for the parts entering Stage 2 before moving to Planning. Unblocked parts with complete specs may enter Stage 2 Planning while unrelated parts still carry `Not supplied:`.

**Next Stage:** Once discovery intent (and blueprint wording, when present) is approved, proceed to [`stage-2-planning.md`](stage-2-planning.md) (or return to [`lifecycle.md`](lifecycle.md)).
