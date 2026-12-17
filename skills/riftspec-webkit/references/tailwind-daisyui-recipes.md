# Tailwind CSS v4 + DaisyUI v5 Component Recipes & Guardrails

Brand-neutral engineering patterns verified across desktop (`1440px`), tablet (`768px`), and mobile (`375px` / `320px`) browser audits. Pair with [assets/foundation.css](../assets/foundation.css).

---

## 1. Setup Order (Compiled Build Primary)

```css
/* Production entry (Vite / PostCSS / @tailwindcss/cli / Next.js) */
@import "tailwindcss";
@plugin "daisyui";
@import "./foundation.css";
@import "./<brand-theme>.css"; /* optional Layer 3 skin */
@import "./site.css";
```

> **Local throwaway prototypes ONLY — never ship `@tailwindcss/browser@4` to production.** Runtime browser compilation hurts LCP/INP and triggers FOUC. If using external CDN links for a quick local mock, pin exact versions and include `integrity="sha384-..." crossorigin="anonymous"` SRI attributes.

```html
<!-- Local prototype ONLY (pin exact versions + SRI before sharing) -->
<link href="https://cdn.jsdelivr.net/npm/daisyui@5.0.0/daisyui.css" rel="stylesheet" crossorigin="anonymous" />
<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4.0.0" crossorigin="anonymous"></script>
<link href="/assets/foundation.css" rel="stylesheet" />
<link href="/assets/<brand-theme>.css" rel="stylesheet" />
```

---

## 2. Anti-FOUC Theme Switching (Pre-Paint + Accessible Toggle)

Place `<meta name="theme-color" content="#0a0e14">` directly **above** this inline `<script>` in `<head>` (before stylesheets, with a CSP nonce or SHA-256 hash when enforcing strict CSP) so the right theme and browser chrome color paint on frame 0 without flashing:

```html
<script>
  (() => {
    const DARK = "obsidian-dark", LIGHT = "obsidian-light";
    let mode = "system";
    try { mode = localStorage.getItem("webkit-theme") || "system"; } catch {}
    const prefersLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
    const active = mode === "light" || (mode === "system" && prefersLight) ? LIGHT : DARK;
    document.documentElement.setAttribute("data-theme", active);
    document.documentElement.style.colorScheme = active === LIGHT ? "light" : "dark";
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", active === LIGHT ? "#f8fafc" : "#0a0e14");
  })();
</script>
```

When toggling themes interactively:
1. Wrap `localStorage.setItem(...)` in `try/catch` (private browsing / iframe safety).
2. Add `document.documentElement.classList.add("theme-switching")`, swap `data-theme`, `colorScheme`, and `<meta name="theme-color">`, force reflow (`void document.documentElement.offsetHeight`), then remove `theme-switching` so surfaces do not flash mid-transition.
3. Update `aria-pressed` and an `aria-live="polite"` status message (e.g., `"Switched to light theme"`).
4. Provide a `@media (prefers-color-scheme: light)` CSS fallback on `:root:not([data-theme])` so no-JS visitors still respect OS preference.

---

## 3. DaisyUI v4 → v5 Pitfall Reference

| Avoid (v4 habit or bug class) | Use in Tailwind v4 + DaisyUI v5 | Why |
|---|---|---|
| `rounded-btn` / `rounded-badge` | `rounded-field` / `rounded-lg` / `rounded-full` | `rounded-btn` removed in v5; silently renders as `0px` square corners. |
| `join` + `join-item` inside padded wrapper | `.ui-segmented` (`rounded-lg p-1 flex-wrap max-w-full`) | Preserves concentric radii and prevents `375px` mobile clipping. |
| `.navbar-start` / `.navbar-center` / `.navbar-end` | `flex items-center justify-between gap-4 min-h-16` | Default 50% start/end columns squeeze links on `768px` tablets. |
| Grid/flex child holding `<pre>` or `<table>` without `min-w-0` | Add `min-w-0` on every grid/flex item holding code/tables | Prevents CSS Grid `min-width: auto` track blowout on `375px` / `320px`. |
| `<svg role="img">` with interactive children | `<svg role="group" aria-label="...">` | ARIA 1.2 hides children of `role="img"` from screen readers. |
| `<tr role="button" tabindex="0">` | `<button type="button">` inside first `<td>` | Preserves native table semantics and keyboard access. |
| `animate-ping` status dot | `.ui-beacon` `box-shadow` halo pulse | Restrained halo pulse gated by `prefers-reduced-motion`. |
| `filter: blur(...)` on full panel swap | Compositor-only `opacity` + `translateY(4px)` | Avoids repaint jank and Safari blur glitches. |
| `min-h-screen` on mobile shells/drawers | `min-h-dvh` / `min-h-svh` | Prevents mobile URL bar from clipping bottom controls. |
| Custom `.btn` state or mobile `44px` overrides inside `@layer components` | Place button-state overrides in `@layer utilities` and use `min-h-11 md:min-h-8` in markup | DaisyUI v5.8+ nests `.btn` inside `@layer utilities > @layer daisyui.*`, which overrides `@layer components`. |
| Applying `3:1` `--ui-control-border` to buttons, segmented containers, or icon chips | Reserve `--ui-control-border` for form inputs/checkboxes/radios/dialogs; use `--color-base-300` / `--ui-border-strong` for chrome | Keeps non-form chrome visually quiet while meeting WCAG 1.4.11 where borders define hit areas. |
| Identical unlabeled `Copy` buttons | `aria-label="Copy <specific command name>"` | Distinguishes multiple Copy buttons for screen readers. |

---

## 4. Canonical Component Patterns

### Sticky Header (`aria-current`) + Mobile Drawer Hygiene
```html
<header class="sticky top-0 z-40 bg-base-100/90 backdrop-blur-md">
  <div class="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-5">
    <a href="/" class="inline-flex shrink-0 items-center gap-2.5 font-semibold tracking-tight text-base-content rounded-lg">
      Brand
    </a>
    <nav aria-label="Primary" class="hidden items-center gap-1 md:flex">
      <a href="/docs/" aria-current="page" class="btn btn-ghost btn-sm rounded-lg bg-base-content/10 font-semibold text-base-content">Docs</a>
      <a href="/pricing/" class="btn btn-ghost btn-sm rounded-lg">Pricing</a>
    </nav>
    <div class="flex shrink-0 items-center gap-2">
      <button type="button" data-theme-toggle aria-pressed="false" class="btn btn-ghost btn-sm btn-square min-h-11 min-w-11 md:min-h-9 md:min-w-9 rounded-lg" aria-label="Switch to light theme">
        <!-- Lucide sun/moon SVG -->
      </button>
      <button type="button" data-menu-toggle class="btn btn-ghost btn-square min-h-11 min-w-11 rounded-lg md:hidden" aria-expanded="false" aria-controls="mobile-nav" aria-label="Open navigation menu">
        <!-- Lucide menu SVG -->
      </button>
    </div>
  </div>
</header>
```
Mobile drawer JS must close on: (1) any link click inside `#mobile-nav`, (2) outside document click, (3) `Escape` key (returning focus to `[data-menu-toggle]`), and (4) viewport resize `>= 768px`.

### Native `<dialog>` Modal / Sheet (Focus Trap + Focus Return)
```html
<dialog id="confirm-delete" class="ui-dialog" aria-labelledby="confirm-delete-title" aria-describedby="confirm-delete-desc">
  <form method="dialog" class="p-6 space-y-4">
    <div class="flex items-start justify-between gap-4">
      <h2 id="confirm-delete-title" class="text-lg font-semibold">Delete API key?</h2>
      <button type="submit" value="cancel" class="btn btn-ghost btn-sm btn-square min-h-11 min-w-11 md:min-h-8 md:min-w-8 rounded-lg" aria-label="Close dialog">
        <!-- Lucide X SVG -->
      </button>
    </div>
    <p id="confirm-delete-desc" class="text-sm text-base-content/80">Revoking <code>prod-ingest</code> immediately blocks requests using this key.</p>
    <div class="flex justify-end gap-2 pt-2">
      <button type="submit" value="cancel" class="btn btn-ghost rounded-field">Cancel</button>
      <button type="submit" value="confirm" class="btn btn-error rounded-field">Delete key</button>
    </div>
  </form>
</dialog>
```
Open with `dialog.showModal()` (native browser focus trap + `inert` background + `Escape` dismissal). Close on backdrop click (`if (e.target === dialog) dialog.close("cancel")`), and on the `close` event return focus to the invoking trigger button.

### Segmented Control: Full ARIA Tabs vs. Mode Toggle
Use **`role="tablist"`** ONLY when paired with `role="tabpanel"` panels, roving `tabindex` (`0` active, `-1` inactive), `aria-controls`, and `ArrowLeft`/`ArrowRight`/`Home`/`End` navigation:

```html
<div class="ui-segmented" role="tablist" aria-label="Comparison view">
  <button id="tab-before" type="button" role="tab" aria-selected="true" aria-controls="panel-before" tabindex="0" class="btn btn-ghost btn-xs min-h-11 md:min-h-7 px-3 font-medium is-active">
    Before
  </button>
  <button id="tab-after" type="button" role="tab" aria-selected="false" aria-controls="panel-after" tabindex="-1" class="btn btn-ghost btn-xs min-h-11 md:min-h-7 px-3 font-medium">
    After
  </button>
</div>
<div id="panel-before" role="tabpanel" aria-labelledby="tab-before">...</div>
<div id="panel-after" role="tabpanel" aria-labelledby="tab-after" hidden>...</div>
```

For a simple filter or view toggle **without** dedicated tabpanels, use `role="group"` + `aria-pressed="true|false"` on normal `<button type="button">` controls instead of `role="tablist"`.

### Narrow 3-Column Header & `@container` Card Pattern
Wrap reusable cards in `@container` so they adapt smoothly to both 3-column grids and narrow sidebars. Never cram an icon chip, heading, and right-aligned pill onto one horizontal row:

```html
<article class="@container min-w-0">
  <div class="flex items-start gap-3">
    <span class="ui-icon-chip mt-0.5" aria-hidden="true">
      <svg class="w-4.5 h-4.5" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" /><path d="m9 12 2 2 4-4" />
      </svg>
    </span>
    <div class="min-w-0 space-y-1">
      <h3 class="text-lg font-semibold text-base-content">Layer 2 — Structure</h3>
      <div><code class="text-xs whitespace-nowrap">rsb-structure.md</code></div>
    </div>
  </div>
</article>
```

### Code Block + Accessible Copy + Keyboard-Instant Switching
- Wrap the parent grid/flex item in `min-w-0`.
- Keep short inline CLI flags/filenames unbroken with `whitespace-nowrap` (`--impact`, `verify-plan.mjs`).
- Give every Copy button a unique `aria-label` (`aria-label="Copy install commands"`), check `const ok = document.execCommand("copy")` in fallback paths, and report `"Copy failed"` if false.
- On keyboard tab/inspector switches (`event.detail === 0`), swap state immediately without decorative animations and push a concise update to an `aria-live="polite"` region.

### Forms, Validation & Responsive Tables
```html
<fieldset class="space-y-4">
  <legend class="text-sm font-semibold">Workspace settings</legend>
  <div class="space-y-1.5">
    <label for="ws-email" class="block text-sm font-medium">Alert email</label>
    <input id="ws-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-invalid="true" aria-describedby="ws-email-hint ws-email-err" class="input input-bordered w-full text-base" />
    <p id="ws-email-hint" class="text-xs text-base-content/75">Receives billing and outage alerts.</p>
    <p id="ws-email-err" class="text-xs text-error" role="alert">Enter a valid email address.</p>
  </div>
</fieldset>
```
- **Validation timing:** Validate on `blur` or `submit` first; once a field is invalid, revalidate live on `input` so errors clear immediately as the user fixes them. For long forms, focus an error summary banner at the top on submit.
- **Submit safety:** Disable or guard double-submits while in flight (keep button width stable with inline spinner), and **never wipe entered form values** when a server request fails.
- **Mobile inputs:** Keep `<input>`, `<select>`, `<textarea>` at `text-base` (`>= 1rem`) on mobile to prevent iOS Safari focus zoom.
- **Responsive tables:** Wrap in `<div class="min-w-0 overflow-x-auto rounded-box border border-base-300 bg-base-200" tabindex="0" role="region" aria-label="Metrics table">`, apply `tabular-nums` to numeric columns, and provide visible scroll cues or stacked mobile rows for narrow screens.
- **Font metric fallback (when self-hosting webfonts):** Pair `@font-face` with `font-display: swap` and a matched fallback `@font-face` using `size-adjust`, `ascent-override`, and `descent-override` (or `font-display: optional` for secondary faces) so webfont load causes zero CLS.
