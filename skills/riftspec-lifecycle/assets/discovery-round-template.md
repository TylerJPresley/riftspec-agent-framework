# Discovery round template

Park the full open agenda on disk first: in `questions.md` beside the blueprint when blueprints exist, or in `_internal/backlog.md` / `_internal/handoff.md` (`## Decisions open`) in repos without blueprints (never create `docs/blueprints/questions.md` unasked). Then run chat rounds as a **guided tour—one narrow topic/plane inside a single layer or part per turn**. Never try to finish a dense layer or part in one turn: split any dense part across turns (`Construction/Addressing → Rules/Guardrails → Limits → Risks/Costs`) and announce "one small topic at a time," never "one part per turn." Size each round to reply effort (`1–2` heavy trade-offs, or `~3–5` tightly coupled quick checks on that same plane; keep lines under 90 characters).

## Shape of a round

```
Recorded: <1-line summary of prior turn's answers banked to disk, plus any delegated routine defaults applied for Owner veto>

### Verified Baseline (brownfield only — omit when nothing new to confirm; never pad empty slots)
- <concise verified code/config/test/spec facts; note any code-vs-doc mismatch explicitly (code outranks docs)>

### Decisions
Focus: <layer or part (sub-topic/plane)> — <k> of <N> open in <queue-file>
<1 sentence: what this stop settles and what downstream work it unlocks.>

1. <choice, competing architectural approaches (2–3 options), or trade-off, one line>
   - a* <recommended answer — short why>
   - b <alternative — short trade-off>
   - c <alternative or defer (leave Not supplied:)>
2. <greenfield or routine Layer 3 default, one line>
   - a* <proposed default — short why>
   - b <custom value>
   - c defer
3. <Owner-only factual blank> — reply with `<format cue, e.g. 10.x.y.0/24>` or `defer`

### Scope Buckets (optional — omit completely when nothing applies; never invent filler to fill a slot)
- **Agent discretion / routine defaults:** <safe internal implementation details or reviewable Layer 3 construction defaults proposed/applied with reasons for veto — kept strictly separate from Owner-only/security blanks>
- **Deferred / out-of-scope:** <items parked in questions.md or _internal/backlog.md; not in active scope>

Reply in shorthand (e.g., `1a 2a 3: 10.10.0.0/24`), or say `apply defaults`, `defer`, `skip part`, or `stop here`.
```

Rules:
- **Brownfield fast-confirm:** When documenting or extending an existing codebase, read source, tests, config, and docs first. Present verified current-state facts in `### Verified Baseline` so the Owner only confirms or corrects target-state changes. When code disagrees with docs, state explicitly that code outranks docs and flag the mismatch (`CONFLICT` / Open Concern).
- **Competing approaches & fuzzy terms:** Before locking a greenfield Layer 2 Structure or new feature architecture, briefly present **2–3 distinct architectural approaches** with concise trade-offs and a recommendation (`a*`/`b`/`c`). Push every fuzzy term (`fast`, `real-time`, `smart`, `clean`, `reliable`) toward a testable limit or definition.
- **Frontier single-plane pacing:** Only questions whose upstream prerequisites are settled belong in a round. Never mix unsettled Layer 1–2 alignment checks with Layer 3 details, never mix two parts, and split dense parts into narrow sub-topics (`<= ~3–5` quick items or `1–2` heavy trade-offs). Keep lines under 90 characters. Each question carries one decision—never bundle unrelated sub-questions under one number.
- **3-bucket separation & routine Layer 3 defaults:** Always keep three buckets distinct in chat and in `questions.md` (tag each `questions.md` row as `[owner-decision]`, `[owner-fact]`, `[security]`, or `[routine-default]`):
  1. **Owner decisions / facts / security:** Product intent, security/permission/outward choices, and Owner-only real-world facts (CIDRs, ranges, budgets, SLAs, secret-rotation schedules, paths). Never invent a guessed `a*` for Owner-only facts—give a 1-line fill cue + `defer` (`Not supplied:`).
  2. **Agent discretion / routine defaults:** Safe implementation internals (never ask micro-questions about helper naming or internal layout) and safe routine Layer 3 construction defaults (not constrained by a Rule/Limit, not security/permission/outward, not an Owner-only fact)—propose clearly as reviewable `Decision`s (`a*` + `Reason:`) for Owner accept/veto.
  3. **Deferred / out-of-scope:** Parked in `questions.md` or `_internal/backlog.md` and excluded from active scope.
- **Delegated routine defaults (`apply sensible defaults`):** When the Owner asks you to apply sensible defaults for routine/low-risk choices, **immediately apply `a*`** to those routine items—updating their `questions.md` rows to `answered` with the concrete default value and logging each with its `Reason:` in the blueprint / `_internal/decisions.md` for Owner veto, confirmed in `Recorded:`. Never leave delegated routine rows blank `open`, and **never** auto-decide security/permission/outward choices or Owner-only real-world facts (keep those gated or `Not supplied:`).
- **Stall → `spike/<slug>` pivot:** When the Owner says they do not know yet how a behavior or UX should feel (stalling a foundational choice), record it as `Not supplied:` and explicitly offer a throwaway **`spike/<slug>`** prototype (alongside any mockup) so they can react to working behavior before locking the spec.
- **Atomic persistence & offline/widget handling:** Update `questions.md` or `_internal/backlog.md` immediately after every reply and confirm in `Recorded:`. Offer direct editing of `questions.md` only if the Owner asks for bulk offline triage. In harnesses with native `ask_question` UI pickers, you may use them interactively for choice items while preserving `Recorded:` and `Focus:` context—never in headless/autonomous loops and never for Owner-only free-text blanks.

## Closing

Discovery ends when a round opens no new questions and the Owner confirms the shared understanding. Each answer is written into the blueprint (or handoff/plan context in non-blueprint repos) for the Owner to approve.
