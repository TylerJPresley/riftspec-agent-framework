# Core 4 — Content, Language & Formatting

Grounded in Shopify Polaris Content Design, GOV.UK Content Style, and Nielsen's Heuristics (*Match between system and the real world*, *Help users recognize, diagnose, and recover from errors*). Applies verbatim across Web, Mobile, Desktop, and CLI.

---

## 1. Voice, Casing & Microcopy Discipline

- **Speak the user's domain language:** Name actions, screens, and statuses after what the human understands—never expose raw database columns, internal enum names, HTTP status codes without explanation, or stack traces in user-facing copy.
- **Sentence case by default:** Use Sentence case for headings, labels, navigation links, buttons, and menu items (`"Save changes"`, `"Delete API key"`, `"Create workspace"`) unless the active Brand Skin explicitly mandates Title Case. Never mix casing styles on one screen.
- **Concrete action verbs:** Label buttons and menu items with *Verb + Object* (`"Delete key"`, `"Export CSV"`, `"Send invite"`) instead of vague `"OK"`, `"Yes"`, `"Submit"`, or `"Click here"`. Append a real ellipsis (`…`) on menu/button triggers that open a follow-up input dialog (`"Rename…"`, `"Export…"`) and on in-progress labels (`"Saving…"`). Keep verbs consistent from trigger → confirmation → feedback (`Save changes` → `Saving…` → `Changes saved`).
- **Cut filler ruthlessly:** Target 1–2 direct sentences per helper or empty-state block. Never repeat a heading verbatim in the subtitle underneath it.
- **Honest scope and limits:** State requirements, destructive consequences, and unsupported states plainly without marketing hype, fake urgency, or artificial cheerfulness.

---

## 2. Constructive Error-Message Formula

Every validation, runtime, network, or permission error must follow a 3-part formula:
1. **What failed** (plain, specific fact — no blame, no `"Oops!"` or `"Something went wrong"`).
2. **Why it failed** (the violated constraint, missing state, or received vs. expected input).
3. **Exact next step** (how to fix it right now, or the exact recovery button/command).

Examples across mediums:
- *Form field:* `"Enter an email address with an @ symbol (for example, name@company.com)."`
- *Permission / 403:* `"You cannot delete prod-ingest because only Workspace Admins can revoke keys. Ask an admin to revoke it or contact support."`
- *CLI:* `"Unknown target 'foo'. Valid targets: kiro, pi, claude, qwen, gemini, codex, opencode. Run 'node scripts/distribute.mjs --help' for examples."`

Keep error copy visible next to the offending control (and summarized at the top of long forms). Never clear the user's valid input when reporting an error.

---

## 3. Empty States, Zero-Result States & Inline Help

- **First-use empty state:** Explain in one sentence what belongs in this view and offer **one unmistakable primary action** to create or import the first item (plus an optional secondary link to docs or sample data).
- **Filtered zero-result state:** Clearly distinguish *"nothing matches your active filters"* from *"this workspace is empty"*, show which query/filters are active, and offer a 1-click **Clear filters** or **Reset search** action.
- **Contextual help & hints:** Place brief constraints *before* the user makes a mistake (e.g., `"At least 12 characters"` or `"CSV up to 10 MB"`) rather than hiding rules until submission fails. Reserve tooltips strictly for supplementary clarification—never put required instructions or critical warnings inside a tooltip.

---

## 4. Data Formatting, Units & Localization

- **Locale-aware formatting:** Format numbers, currencies, percentages, and dates using platform locale APIs (`Intl.NumberFormat`, `Intl.DateTimeFormat`, native OS formatters) rather than hardcoded `MM/DD/YYYY` or manual string concatenation. Use ISO-8601 (`2026-12-17T14:30:00Z`) in machine-readable output (`--json`, CSV, logs).
- **Relative vs. absolute timestamps:** Relative times (`"4 minutes ago"`) are helpful for live activity feeds, but pair them with an accessible exact timestamp + timezone (hover/focus tooltip or adjacent metadata) for audit logs, billing, and records older than 24 hours.
- **Explicit units & scales:** Always show units (`ms`, `MB`, `USD`, `%`) beside values with non-breaking spaces (`10&nbsp;MB`) so short units or numbers never orphan across line wraps, and use consistent precision within a column.
- **Structured multi-part records:** Present recurring multi-segment attributes (operating schedules, specifications, key-value metadata) as scannable aligned rows with clear active and muted state cues rather than raw concatenated text strings.
- **Text expansion & RTL resilience:** Expect translated strings to grow `30–40%` longer than English. Avoid rigid single-line truncation on primary buttons or cramped fixed-width columns without graceful wrapping or accessible full-text inspection.
