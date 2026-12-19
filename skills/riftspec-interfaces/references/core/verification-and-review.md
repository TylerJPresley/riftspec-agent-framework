# Core 7 — Verification, Cold Technical Review & Outside Visitor Critique

Implements Assertion **I7**: never declare an interface finished by reading source code alone, and never let the builder agent be the sole judge of its own work.

---

## 1. Two-Pass Verification Model

Every non-trivial interface passes **two independent checks** before shipping:

1. **Pass A — Deterministic & Cold Technical Review** *(mechanical truth + spec/accessibility/medium compliance)*
2. **Pass B — Outside First-Time-Visitor Critique** *(first-impression clarity, entry-point discovery, skepticism, and task friction)*

The builder produces the **Rendered Evidence Pack**; an independent fresh-context reviewer (`riftspec-reviewer` when running under Riftspec Agent Framework, or a separate reviewer session standalone) evaluates the pack with **zero builder narrative**.

---

## 2. Rendered Evidence Pack (By Medium)

The builder must capture fresh artifacts *after the final edit* before invoking review:

| Medium | Mechanical Checks | Rendered Artifacts Required for Review |
|---|---|---|
| **Web / Mobile Web** | Contrast/token gate (`riftspec-interfaces-verify.mjs`), JS/CSS build clean, HTML/link checks | Full-page & viewport screenshots at **`1440×900`**, **`768×1024`**, **`375×812`**, and **`320×568`** in **both dark and light modes**, plus key interactive states (open drawer/modal, active tabs, form error state) and `200%` zoom check |
| **Mobile (iOS / Android)** | Build/lint/a11y inspector checks | Small & large device screenshots in **dark + light modes**, **`200%` Dynamic Type / font scaling** capture, keyboard-open form capture, and empty/error state captures |
| **Desktop** | Build/lint/shortcut & focus checks | Standard & compact window-size captures, **OS dark + light + high-contrast** captures, HiDPI scaling check, and keyboard-only navigation/focus walkthrough |
| **CLI / TUI** | Unit tests, schema/JSON check, exit-code tests | Verbatim transcripts of: (1) `--help`, (2) happy-path TTY run, (3) piped non-TTY run (`NO_COLOR=1` / no ANSI escapes), (4) `--json` output parsed cleanly, (5) invalid-arg usage error (`exit 2`), and (6) `SIGINT` / failure path |

---

## 3. Pass A — Cold Technical Interface Review (`riftspec-reviewer` Handoff)

Hand a fresh-context reviewer **only**:
- Active blueprint / product brief (or task goal)
- Active `references/core/*`, `references/mediums/<medium>.md`, and active stack/brand guide
- The Rendered Evidence Pack (screenshots / transcripts + deterministic check outputs)
- Raw `git diff` (zero builder explanations, excuses, or "what I tried" summaries)

**Cold Review Rubric (any P0/P1 = `FAIL`):**
- **P0 (Ship blocker):** Broken core task flow, contrast failure (`< 4.5:1` text / `< 3.0:1` controls), keyboard trap or unreachable action, data loss / silent destructive action, XSS/secret leak, non-TTY CLI hang, or broken responsive reflow (`320px` horizontal blowout).
- **P1 (Must fix):** Missing loading/empty/error states, obscured focus behind sticky bar (WCAG 2.2 SC 2.4.11), unreadable dark/light theme parity, wrong exit codes or `stderr` leaking into `stdout`, clipped labels/buttons, or violation of active brand visual bans.
- **P2 (Polish):** Minor optical misalignment, awkward wrapping, or verbose copy that can be tightened.

**No self-overruling:** On `FAIL`, fix the root defect, re-capture fresh evidence, and send cold citations back to the reviewer to flip `PASS`. On single-agent harnesses without isolated subagents, run all deterministic checks + capture/inspect the rendered artifacts yourself and report **`UNVERIFIED: no isolated subagent for cold interface review`** honestly.

---

## 4. Pass B — Outside First-Time-Visitor Critique (The Insider Blind-Spot Check)

Internal visual and accessibility reviews routinely pass while **first-time visitor comprehension still fails** (entry points buried too low, overly intimidating defaults, missing concrete proof, or dense jargon above the fold).

Before a public launch or major redesign, run a **separate cold persona pass** (a fresh session, an outside model, or a real human who has not seen the build) using this rubric:

1. **First-screen impact & 5-second test:** Without scrolling or knowing the backstory, does Viewport 1 command visual attention with an unmistakable focal stage (artwork/photography with contrast scrim, live workbench, or bold editorial composition—reject generic flat text-and-buttons hero dumps on Persuade/destination pages), and can a newcomer immediately say what this product does, who it is for, and what to click/run first?
2. **Entry-point discovery & direct conversion target:** Are the lightest, lowest-risk ways to try the product surfaced early, and do navbar + above-the-fold CTAs link *directly* to the real conversion destination with visible labels (never an unlabeled icon, search filter, or internal detour) rather than forcing visitors through heavy theory first?
3. **Skepticism & verifiable proof:** Does the interface show concrete, inspectable evidence (real output, worked examples, honest trade-offs / "when to skip") instead of generic claims?
4. **Density, proportion & visual rhythm:** Check rendered views across `375px`, `1024px`, `1440px`, and `1920px+` (not just source code) for unmistakable surface separation in both dark and light modes, clear section transitions beyond font size alone, combined hero-to-section seam padding, single-row paired CTA ergonomics at desktop widths, eager loading of Viewport-1 media, optical pill/badge centering, and proportional desktop vs. touch control sizing—flag anything cramped, bloated, or visually flat.
5. **Default posture:** Do interactive pickers, forms, and commands default to the safest, most common starting path rather than the heaviest advanced mode?

Triage every outside finding explicitly: **Apply now**, **Defer**, or **Reject with reason**—never rubber-stamp outside feedback that weakens an accessibility floor or core product invariant.
