# Discovery round template

Park the full open agenda in `docs/blueprints/questions.md` first, then run chat rounds as a **guided tour—one narrow topic/plane inside a single layer or part per turn**. Never try to finish a dense layer or part in one turn: split any dense part across multiple turns (Construction/Addressing → Rules/Guardrails → Limits → Risks/Costs) and never announce "one part per turn." Size each round to reply effort (`1–2` heavy trade-offs, or `~3–5` tightly coupled quick checks on that same plane).

## Shape of a round

```
Recorded: <1-line summary of prior turn's answers banked to questions.md / draft blueprint>

### Decisions
Focus: <layer or part (sub-topic/plane)> — <k> of <part-open> open here (<N> total in questions.md)
<1 sentence: what this stop settles and what downstream work it unlocks.>

1. <choice or trade-off question, one line>
   - a* <recommended answer — short why>
   - b <alternative>
   - c defer (leave Not supplied:)
2. <greenfield default, one line>
   - a* <proposed default — short why>
   - b <custom value>
   - c defer
3. <Owner-only factual blank> — reply with `<format cue, e.g. 10.x.y.0/24>` or `defer`

Reply in shorthand (e.g., `1a 2a 3: 10.10.0.0/24`), or say `defer`, `skip part`, or `stop here`.
```

Rules:
- Only questions whose upstream prerequisites are settled belong in a round. Never mix unsettled Layer 1–2 alignment checks with Layer 3 details, never mix two parts, and split dense parts into narrow sub-topics (`<= ~3–5` quick items or `1–2` heavy trade-offs).
- After each owner reply, immediately update `questions.md` (`answered` or `not decided`) and confirm what was banked in the opening `Recorded:` line before moving to the next stop.
- Facts the agent can look up are resolved before the round, not asked.
- Match question shape to the unknown: use `a*`/`b`/`c defer` for choices and greenfield defaults; for Owner-only real-world facts (CIDRs, ranges, budgets, repo paths), never invent a guessed `a*` value—give a crisp 1-line fill cue + `defer`.
- Each question carries one decision (or one cohesive proposal confirmation). Never bundle unrelated `(a)/(b)/(c)` sub-triages plus open blank-fills under a single number.
- A question answerable only by reaction gets a throwaway to react to, and its answer opens the next round.
- Offer direct editing of `questions.md` only if the owner asks for bulk offline triage.

## Closing

Discovery ends when a round opens no new questions and the owner confirms the shared understanding. Each answer is written into the riftspec-blueprints documents as a draft for the owner to approve.
