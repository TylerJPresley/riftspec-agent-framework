# Core 0 — Principles & Conflict Precedence

Load this file first before designing, styling, or auditing any human-facing interface across Web, Mobile, Desktop, or CLI / TUI.

---

## 1. Seven Root Assertions (`I1–I7`)

Every rule in `references/core/`, `references/mediums/`, `references/stacks/`, and `references/brands/` traces back to one of these seven falsifiable principles:

- **I1. Intent and task before surface.** Start from who is arriving, their mode (*Persuade*, *Read*, or *Operate*), and the job they must finish. Never begin by picking a component library, card grid, or color scheme and stuffing content into it afterward.
- **I2. Separate Core, Medium, Stack, and Brand.** Universal human-interface rules stay strictly separate from platform bindings (`web`, `mobile`, `desktop`, `cli`), implementation frameworks (`tailwind-daisyui`, SwiftUI, Compose, etc.), and brand identity (`obsidian` or client brand). Swapping a brand or CSS stack must never force rewriting UX, accessibility, or verification rules.
- **I3. Accessibility, safety, and trust are hard floors.** Operability across every input method (pointer, touch, keyboard, screen reader, non-TTY/pipe), reversible or explicitly confirmed destructive actions, and security/privacy hygiene override every aesthetic, layout, or motion preference.
- **I4. Design for failure and real conditions, not happy-path screenshots.** A screen or command is unfinished until it handles loading, empty, zero-result, validation error, partial failure, auth/permission expiry, narrow viewports/terminal widths, dark/light (or `NO_COLOR`), and reduced-motion preferences.
- **I5. Clarity and restraint beat decoration.** Speak the user's language, favor recognition over recall, explain errors with *what failed + why + how to fix*, and remove every border, badge, animation, or sentence that does not advance the user's task.
- **I6. Native platform primitives first.** Reach for the platform's own semantic, accessible primitives (semantic HTML + native `<dialog>` + compiled CSS on Web; native OS controls on Mobile and Desktop; POSIX flags, `stdin`/`stdout`/`stderr`, and stable exit codes on CLI) before introducing custom JS widgets or runtime dependencies.
- **I7. Self-contained craft, verified by evidence—never self-graded from code.** Pull zero external skills at runtime. Check countable rules with deterministic scripts (contrast, tokens, links, exit codes, schemas) and judge perceptual quality from real rendered artifacts through independent cold review and an outside first-time-visitor check.

---

## 2. Five-Tier Conflict Precedence Ladder

When two guidelines disagree, apply the higher tier without compromise:

1. **Accessibility, Safety & Security Hard Floors** — WCAG 2.2 AA contrast/focus/keyboard/touch/motion, safe destructive confirmations, XSS/CSP/SRI/secret hygiene.
2. **Project Brief & Active Brand Skin** — Explicit owner product goals, brand palette, typography, and visual bans.
3. **Active Medium Adapter** — Native OS, browser, or POSIX/TTY idioms (`web`, `mobile`, `desktop`, `cli`).
4. **Active Implementation Stack Guardrails** — CSS layer order, framework pitfalls, compositor-only animation rules.
5. **Core UX, Content & Editorial Preferences** — Sentence-case defaults, prose measure, and stylistic defaults when tiers 1–4 are silent.

---

## 3. Universal Anti-Slop Discipline

Reject these default AI interface habits across every medium:
- **Template reflex:** Defaulting to a split hero + three equal SaaS cards on Web, a crowded bottom tab bar on Mobile, or an unstructured wall of text in CLI output without earning the layout from the user's task.
- **Boxed-everything clutter & washed-out surfaces:** Putting heavy borders around every paragraph instead of using proximity and alignment—or letting light-mode cards, panels, and backgrounds blend into one undifferentiated flat tone.
- **One-size-fits-all sizing & bare hierarchy:** Inflating compact fine-pointer controls to touch-target sizes across desktop cards, or expecting raw heading font size alone to carry section boundaries.
- **Silent guessing on ambiguity:** Inventing auth rules, billing limits, destructive defaults, or permissions instead of surfacing unknowns to the Owner.
- **Decorative motion & status spam:** Unpausable ambient loops (`> 5s`), unprompted scroll-fade reveals on body sections, or emoji/Unicode glyphs standing in for real icons or status labels.
- **Self-graded shipping:** Declaring an interface "polished" from reading HTML/CSS/code without inspecting rendered viewports or running the medium's verification pack.
