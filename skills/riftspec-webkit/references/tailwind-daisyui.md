# Tailwind CSS v4 + DaisyUI v5 Foundation (Layer 2)

Use this guide as the **brand-neutral CSS & component implementation layer** whenever building with Tailwind CSS v4 and DaisyUI v5—regardless of color palette or brand theme. Pair [foundation.css](../assets/foundation.css) with any DaisyUI v5 theme (stock or a swappable Layer 3 brand skin such as [obsidian-theme.md](obsidian-theme.md)).

Load [tailwind-daisyui-recipes.md](tailwind-daisyui-recipes.md) before writing markup.

---

## 1. CSS Layer, Build & Load-Order Hygiene

- **Production build first:** Compile Tailwind CSS v4 + DaisyUI v5 at build time (`@tailwindcss/cli`, Vite, or PostCSS). **Never ship `@tailwindcss/browser@4` to production** (runtime JIT causes severe LCP/INP regressions and FOUC; reserve CDN runtime strictly for local throwaway prototypes, with exact version pins and SRI hashes).
- **Load order:** Tailwind CSS v4 + DaisyUI v5 → [foundation.css](../assets/foundation.css) → active Layer 3 brand theme stylesheet → site-specific `site.css`.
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

- **Viewport units:** Use `min-h-dvh` / `min-h-svh` instead of `min-h-screen` (`100vh`) on full-height shells and drawers so mobile browser chrome does not clip bottom actions.
- **Container queries:** Use Tailwind v4 native `@container` (`@sm:`, `@md:`, `@lg:`) on reusable cards, sidebars, and dashboard widgets that appear in narrow and wide slots.
- **Touch & desktop hit targets:** Enforce `>= 44×44px` (`min-h-11 min-w-11`) below `768px` and `>= 24×24px` on desktop (WCAG 2.2 SC 2.5.8).
- **Logical CSS utilities for RTL:** Prefer `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, and `text-start` over physical `ml-*`/`mr-*`/`left-*`/`right-*`. Avoid `whitespace-nowrap` on long translatable prose buttons.
- **WCAG 1.4.13 hover/focus popovers:** Never hide critical actions behind `:hover`; any tooltip or hover popover must remain hoverable, open on keyboard focus, and dismiss on `Escape`.

---

## 4. Iconography, Diagrams & Framed Media

### Standardized Lucide Outline SVGs (Zero Raw Unicode / Emoji)
- Use **Lucide** (or Heroicons outline) inline SVGs with `1.75px` stroke width (`2px` for `16px` micro-checkmarks), `round` linecap/linejoin, explicit `width`/`height`, and `aria-hidden="true"` when paired with text.
- Sizes: `16px` (`w-4 h-4`) for inline list markers and buttons; `18–20px` inside `.ui-icon-chip`.
- Never use raw Unicode glyphs (`✓`, `✗`, `+`, `–`) or emoji as UI icons, and never signal status by color alone (pair icon + label).
- **Narrow columns (`md:grid-cols-3` / `lg:grid-cols-3`):** Stack `.ui-icon-chip` above `h3`, or place a `whitespace-nowrap` filename/badge under `h3`—never cram an icon chip, heading, and right-aligned pill onto one horizontal row.

### Theme-Token Inline SVG Diagrams
- Wire diagram fills, strokes, and labels exclusively to CSS custom properties (`var(--color-primary)`, `var(--color-warning)`, `var(--color-success)`, `var(--color-base-200)`, `var(--color-base-content)`, `var(--ui-code-bg)`, `var(--ui-border-strong)`, `var(--ui-text-muted)`—all defined with fallbacks in `foundation.css`).
- **ARIA semantics:** Use `role="img"` + `aria-label` on static informative SVGs. If an `<svg>` contains interactive focusable children (`<circle role="button">`, `<g role="button">`), use `role="group"` + `aria-label` on the `<svg>` (never `role="img"`).
- Attach `.svg-flow-pulse` (glowing/fading comet via `getTotalLength()` + `stroke-dasharray` + matching `color`) and `.svg-dash-flow` (marching dashes on dashed return loops) from `foundation.css` to directional SVG connectors; both disable cleanly under `prefers-reduced-motion: reduce` and any manual motion-pause toggle.

### Responsive & Dark/Light Media
- Declare explicit `width` and `height` (or `aspect-*`), serve AVIF/WebP via `<picture>` or `srcset` + `sizes`, use `loading="lazy" decoding="async"` below the fold (`fetchpriority="high"` on the hero LCP image), and adapt bright screenshots for dark mode via `<source media="(prefers-color-scheme: dark)">` or theme-matched assets.

---

## 5. Accessible Interactive Patterns

See [tailwind-daisyui-recipes.md](tailwind-daisyui-recipes.md) for copy-paste implementations of:
- Anti-FOUC theme switching (`localStorage` `try/catch`, `system`/`light`/`dark`, `prefers-color-scheme` fallback, transition suppression, `aria-pressed`).
- Sticky header (`aria-current="page"`) + mobile drawer (close on link click, outside click, `Escape`, resize `>= 768px`).
- Native `<dialog>` modals/drawers (`showModal()`, `overscroll-behavior: contain`, focus return).
- Proper `role="tablist"` (roving `tabindex` + `aria-controls` + `role="tabpanel"`) vs. `role="group"` + `aria-pressed` toggles.
- Forms (`aria-invalid`, `aria-describedby`, `<fieldset>`/`<legend>`, blur/submit validation timing, double-submit guard, server-error input preservation).
- Responsive tables (semantic `<button>` inside `<td>`, never `role="button"` on `<tr>`; horizontal scroll cues / mobile stacking).
- Unique Copy `aria-label` + honest clipboard fallback, keyboard-instant switching (`event.detail === 0`), and compositor-only panel swaps (`opacity` + `transform`).
