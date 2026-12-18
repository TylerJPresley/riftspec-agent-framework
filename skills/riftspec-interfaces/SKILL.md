---
name: riftspec-interfaces
description: "Design, build, and audit human–product interfaces across Web, Mobile, Desktop, and CLI/TUI with a self-contained, zero-dependency 3-axis skill: Axis 1 universal human-interface core (7 domains covering intent/IA, operability/inputs, perception/motion, content/language, component contracts, task lifecycles, and cold technical + outside-visitor review), Axis 2 platform medium adapters (Web, Mobile, Desktop, CLI/TUI), and Axis 3 swappable medium implementation packs and brand skins (ships a verified Web medium default: Tailwind CSS v4 + DaisyUI v5 + Obsidian dark/light verified across 106 WCAG 2.1 AA + 1.4.11 contrast pairs, overrideable per project). Use when designing, building, redesigning, styling, or auditing any user-facing interface; not for pure backend internals or data pipelines."
license: "MIT"
compatibility: "Plain Markdown and CSS; verification script in scripts/ needs Node.js 20+"
metadata:
  version: "0.1.0"
---

# Riftspec Interfaces

Intent: give AI coding agents a self-contained, principles-first system for designing, implementing, and independently verifying how humans interact with software across **Web**, **Mobile**, **Desktop**, and **CLI / TUI**—separating universal human-interface craft from platform mechanics, implementation stacks, and swappable brand skins.

---

## 1. Root Assertions (Summary — full rules in `references/core/principles.md`)

- **I1. Intent and task before surface:** Start from the user's mode (*Persuade*, *Read*, *Operate*) and task flow—never from a component list or palette.
- **I2. Separate Core, Medium, Stack, and Brand:** Universal UX stays decoupled from platform bindings, CSS/UI frameworks, and brand skins so any layer swaps cleanly.
- **I3. Accessibility, safety, and trust are hard floors:** Multi-modal operability, safe destructive actions, and security/privacy override every visual or motion choice.
- **I4. Design for failure and real conditions:** Handle loading, empty, error, auth expiry, constrained viewports/widths, dark/light (or `NO_COLOR`), and reduced-motion states before shipping.
- **I5. Clarity and restraint over decoration:** Plain user language, actionable errors (*what failed + why + how to fix*), and zero gratuitous chrome or motion.
- **I6. Native platform primitives first:** Prefer the medium's semantic building blocks before adding custom abstractions or runtime dependencies.
- **I7. Self-contained craft, verified by evidence:** Zero external skill pulls; verify countable rules deterministically and verify perceptual quality via rendered artifacts plus independent review.

---

## 2. Precedence Ladder (Highest Wins)

When two guidelines conflict, resolve strictly in this order:

1. **Accessibility, Safety & Security Hard Floors** (WCAG 2.2 AA contrast/focus/keyboard/touch/motion, safe destructive confirmations, XSS/CSP/secret hygiene).
2. **Project Brief & Active Brand Skin** (product goals, palette, typography, visual bans).
3. **Active Medium Adapter & Platform Conventions** (`web`, `mobile`, `desktop`, `cli` idioms and native primitives).
4. **Active Implementation Stack Guardrails** (CSS layers, framework ARIA contracts, compositor-only transitions).
5. **Core UX, Content & Editorial Preferences** (apply whenever higher rules are silent).

---

## 3. Lazy-Load Router (Load Only What Applies)

Always load **`references/core/principles.md`** and the relevant Core domains for your task, then load **only** the active medium adapter(s) and stack/brand files. For hybrid apps (such as Electron or Tauri), load `core` + `mediums/web.md` + `mediums/desktop.md`.

### Axis 1 — Universal Core (`references/core/`)

| Path | Domain | Load when |
|---|---|---|
| `references/core/principles.md` | 0 · Principles | Always first: `I1–I7` assertions, precedence tie-breakers, and anti-slop discipline. |
| `references/core/intent-and-structure.md` | 1 · Purpose & Structure | Planning any screen, route, or command tree: user modes (*Persuade / Read / Operate*), IA, navigation models, cognitive load. |
| `references/core/operability-and-inputs.md` | 2 · Inputs & Operability | Designing controls or navigation: multi-modal floors (pointer, touch, keyboard, assistive tech, non-TTY), focus rules, drag alternatives, auth usability. |
| `references/core/perception-and-motion.md` | 3 · Perception & Motion | Setting visual hierarchy, semantic token roles, contrast/non-color signals, typography/rhythm, interaction states, and motion ethics. |
| `references/core/content-and-language.md` | 4 · Content & Language | Writing UI labels, headings, error messages, empty states, help copy, or formatted dates/numbers/currencies/timezones. |
| `references/core/component-contracts.md` | 5 · Component Contracts | Choosing or building interactive primitives across all 5 families (Actions, Selection/Inputs, Containment/Overlays, Data/Charts, Status). |
| `references/core/task-lifecycles.md` | 6 · Task Lifecycles | Building stateful flows: async/empty/error/offline, search/filter/sort/bulk, wizards/autosave/guards, safety/auth/RBAC, uploads/jobs, feedback ladder. |
| `references/core/verification-and-review.md` | 7 · Verification & Review | Before declaring any interface done: deterministic gates, rendered evidence packs, cold technical review (`riftspec-reviewer`), and outside first-time-visitor critique. |

### Axis 2 — Medium Adapters (`references/mediums/`)

| Path | Medium | Load when |
|---|---|---|
| `references/mediums/web.md` | Web & Mobile Web | Building browser sites, docs, web apps, or PWAs: HTML/DOM/ARIA, WCAG 2.2 CSS specifics, CWV, SEO/OG/JSON-LD, CSP/SRI, RTL/print, multi-viewport screenshot loop. |
| `references/mediums/mobile.md` | Native Mobile (iOS / Android) | Building native or cross-platform mobile apps: HIG vs. Material 3 conventions, thumb zones, safe areas, gestures/haptics, Dynamic Type, VoiceOver/TalkBack, offline/permissions. |
| `references/mediums/desktop.md` | Desktop (macOS / Windows / Linux) | Building native, Electron, or Tauri workstation apps: window lifecycle, global vs. in-window menus, `⌘`/`Ctrl` shortcuts, split panes, native file/clipboard/tray, HiDPI. |
| `references/mediums/cli.md` | CLI & TUI (Terminal) | Building command-line tools or interactive TUIs: `clig.dev` grammar, flags/stdin/pipes, TTY vs. `--yes`, `stdout`/`stderr`, ANSI/`NO_COLOR`, TUI navigation, POSIX exit codes, `SIGINT`, secret hygiene. |

### Axis 3 — Swappable Medium Implementation Packs & Brand Skins

Axis 3 holds medium-specific implementation packs and brand skins so agents can enforce consistent, verifiable outcomes out of the box while remaining cleanly overrideable per project:

- **Web Medium (`web`) default:** When building for the Web without a project-specified stack or brand, use the verified `web` default below (`Tailwind CSS v4 + DaisyUI v5` + `Obsidian`). Non-Web mediums (`mobile`, `desktop`, `cli`) use Axes 1–2 with native platform primitives (Axis 3 stays structured per medium for future packs).
- **Override Contract (Precedence Tier 2):** Whenever `AGENTS.md`, a project brief, or existing repo files specify another stack or brand, skip or replace the matching Axis 3 files—Axes 1 (`Core`) and 2 (`Mediums`) remain 100% active.
- **Verify custom Web themes mechanically:** Custom DaisyUI v5 themes overriding Obsidian run the exact same 28-token, no-JS fallback, and 106-pair WCAG 2.1 AA + 1.4.11 gate via `node scripts/riftspec-interfaces-verify.mjs --theme-css <path>`.

| Path | Medium · Role | Load when |
|---|---|---|
| `references/stacks/tailwind-daisyui.md` | Web (`web`) · Stack Default | Building Web UI with Tailwind CSS v4 + DaisyUI v5 (CSS `@layer` hygiene, v4→v5 guardrails, Lucide SVGs, theme-token diagrams). Skip or swap when the project specifies another Web stack. |
| `references/stacks/tailwind-daisyui-recipes.md` | Web (`web`) · Stack Recipes | Writing Tailwind v4 + DaisyUI v5 interactive markup (anti-FOUC theme toggle, sticky header, `<dialog>`, ARIA tabs, forms, sortable grids, OTP, upload dropzones, copy buttons). |
| `assets/foundation.css` | Web (`web`) · Stack Asset | Brand-neutral CSS foundation stylesheet for Tailwind v4 + DaisyUI v5. |
| `references/brands/obsidian.md` | Web (`web`) · Brand Skin Default | Applying the Obsidian Dark / Light visual identity (palette, shadow-as-border elevation, syntax tokens, type scale, visual bans, and override guide). Swap via Tier 2 on client or project brands. |
| `assets/obsidian-daisyui-theme.css` | Web (`web`) · Brand Skin Asset | Drop-in Obsidian Dark / Light DaisyUI v5 stylesheet (`106/106` WCAG 2.1 AA + 1.4.11 verified). |

### Tooling

| Path | Purpose |
|---|---|
| `scripts/riftspec-interfaces-verify.mjs` | Zero-dependency Node.js 20+ gate verifying frontmatter, recursive Markdown links, zero personal paths, zero orphan references, and Web (`web`) Axis 3 theme CSS (braces, 28 DaisyUI v5 tokens, no-JS fallback, 106 WCAG pairs — pass `--theme-css <path>` to verify custom brand overrides). |
| `LICENSE` | MIT License. |
