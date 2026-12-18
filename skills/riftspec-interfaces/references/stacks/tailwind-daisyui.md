# Web Medium (`web`) Stack — Tailwind CSS v4 + DaisyUI v5 Foundation

This is the **Web medium (`web`)** Axis 3 default implementation stack. Use it alongside `references/core/*` and [../mediums/web.md](../mediums/web.md) when building Web UI with Tailwind CSS v4 and DaisyUI v5 (or when a Web project specifies no CSS framework). Pair [../../assets/foundation.css](../../assets/foundation.css) with any DaisyUI v5 theme—either the verified Web brand default ([../brands/obsidian.md](../brands/obsidian.md)) or your own project theme.

When `AGENTS.md`, a project brief, or an existing repository specifies another Web stack, skip this file via Precedence Tier 2 while keeping Axes 1 (`Core`) and 2 (`Mediums`) active.

Load [tailwind-daisyui-recipes.md](tailwind-daisyui-recipes.md) before writing interactive markup.

---

## 1. CSS Layer, Build & Load-Order Hygiene

- **Production build first:** Compile Tailwind CSS v4 + DaisyUI v5 at build time (`@tailwindcss/cli`, Vite, or PostCSS). **Never ship `@tailwindcss/browser@4` to production** (runtime JIT causes LCP/INP regressions and FOUC; reserve CDN runtime strictly for throwaway local mocks with pinned versions and SRI hashes).
- **Load order:** Tailwind CSS v4 + DaisyUI v5 → [../../assets/foundation.css](../../assets/foundation.css) → active Brand Skin stylesheet → site-specific `site.css`.
- **Layer hygiene & DaisyUI v5.8+ cascade:** Wrap custom structural styles inside `@layer base` or `@layer components`. Because DaisyUI v5.8+ nests `.btn` / `.btn-ghost` inside `@layer utilities > @layer daisyui.*`, place custom button-state overrides (`.is-active`, outline borders, and `< 768px` `min-h-11` touch-target rules) in `@layer utilities` or responsive Tailwind classes (`min-h-11 md:min-h-8`) so utilities do not silently override them.
- **Border restraint (WCAG 1.4.11 scoping):** Reserve `--ui-control-border` (`>= 3:1`) strictly for **form inputs (`<input>`, `<select>`, `<textarea>`, checkboxes, radios) and modal dialogs** where the border is the sole boundary cue. Keep text-labeled secondary buttons, segmented controls, icon chips, and inline `<code>` on whisper-quiet `--color-base-300` / `--ui-border-strong`.
- **No grid blowouts:** Always declare `min-w-0` on flex and CSS grid children holding `<pre>`, `<code>`, wide tables, or truncated strings—otherwise `min-width: auto` blows out tracks and clips controls at `375px` and `320px`.

---

## 2. DaisyUI v4 → v5 Non-Negotiable Guardrails

1. **Never use removed v4 radius classes:** `rounded-btn` silently renders as `0px` square corners in v5. Use `rounded-field` or Tailwind `rounded-lg` / `rounded-md`; replace `rounded-badge` with `rounded-full` or `rounded-selector`.
2. **Never build segmented controls with `join` + `join-item` inside a padded wrapper:** Use `.ui-segmented` (`rounded-lg p-1 flex-wrap max-w-full`, defined in `foundation.css`) wrapping `rounded-md` buttons so multi-button controls stay concentric and wrap cleanly at `375px`.
3. **Never use `.navbar-start` / `.navbar-center` / `.navbar-end` for dense navbars:** Their 50% columns squeeze center links on `768px–1024px` tablets. Use `flex items-center justify-between gap-4 min-h-16`.
4. **Never use Tailwind `animate-ping` for status dots:** Use `.ui-beacon` (`box-shadow` halo pulse gated by `prefers-reduced-motion`).

---

## 3. Responsive, Viewport & i18n/RTL Primitives

- **Viewport units & safe areas:** Use `min-h-dvh` / `min-h-svh` instead of `min-h-screen` (`100vh`) on full-height shells and drawers; apply `pb-[env(safe-area-inset-bottom)]` on fixed bottom bars and sheets.
- **Container queries:** Use Tailwind v4 native `@container` (`@sm:`, `@md:`, `@lg:`) on reusable cards, sidebars, and dashboard widgets that appear in narrow and wide slots.
- **Touch & desktop hit targets:** Enforce `>= 44×44px` (`min-h-11 min-w-11`) below `768px` and `>= 24×24px` on desktop (WCAG 2.2 SC 2.5.8).
- **Logical CSS utilities for RTL:** Prefer `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, and `text-start` over physical `ml-*`/`mr-*`/`left-*`/`right-*`. Avoid `whitespace-nowrap` on long translatable prose buttons.

---

## 4. Iconography, Diagrams & Framed Media

### Standardized Lucide Outline SVGs (Zero Raw Unicode / Emoji)
- Use **Lucide** (or Heroicons outline) inline SVGs with `1.75px` stroke width (`2px` for `16px` micro-checkmarks), `round` linecap/linejoin, explicit `width`/`height`, and `aria-hidden="true"` when paired with text.
- Sizes: `16px` (`w-4 h-4`) for inline list markers and buttons; `18–20px` inside `.ui-icon-chip`.
- **Narrow columns (`md:grid-cols-3` / `lg:grid-cols-3`):** Stack `.ui-icon-chip` above `h3`, or place a `whitespace-nowrap` filename/badge under `h3`—never cram an icon chip, heading, and right-aligned pill onto one horizontal row.

### Theme-Token Inline SVG Diagrams
- Wire diagram fills, strokes, and labels exclusively to CSS custom properties (`var(--color-primary)`, `var(--color-warning)`, `var(--color-success)`, `var(--color-base-200)`, `var(--color-base-content)`, `var(--ui-code-bg)`, `var(--ui-border-strong)`, `var(--ui-text-muted)`—all defined with fallbacks in `foundation.css`).
- **ARIA semantics:** Use `role="img"` + `aria-label` on static informative SVGs. If an `<svg>` contains interactive focusable children (`<circle role="button">`, `<g role="button">`), use `role="group"` + `aria-label` on the `<svg>` (never `role="img"`).
- Attach `.svg-flow-pulse` and `.svg-dash-flow` from `foundation.css` to directional SVG connectors; both disable cleanly under `prefers-reduced-motion: reduce` and `[data-motion="paused"]`.

---

## 5. Accessible Interactive Patterns

See [tailwind-daisyui-recipes.md](tailwind-daisyui-recipes.md) for copy-paste implementations of anti-FOUC theming, sticky headers + drawers, native `<dialog>`, ARIA tabs vs. toggles, forms, sortable/bulk tables, paste-friendly auth/OTP inputs, file upload dropzones, and accessible copy buttons.
