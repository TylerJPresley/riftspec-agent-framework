# Web Stack Recipes — Tailwind CSS v4 + DaisyUI v5

Brand-neutral engineering patterns verified across desktop (`1440px`), tablet (`768px`), and mobile (`375px` / `320px`) browser audits. Pair with [../../assets/foundation.css](../../assets/foundation.css) and [tailwind-daisyui.md](tailwind-daisyui.md).

---

## 1. Setup Order (Compiled Build Primary)

```css
/* Production entry (Vite / PostCSS / @tailwindcss/cli / Next.js) */
@import "tailwindcss";
@plugin "daisyui";
@import "./foundation.css";
@import "./<brand-theme>.css"; /* optional Brand Skin */
@import "./site.css";
```

> **Local throwaway prototypes ONLY — never ship `@tailwindcss/browser@4` to production.** Runtime browser compilation hurts LCP/INP and triggers FOUC.

---

## 2. Anti-FOUC Theme Switching (Pre-Paint + Accessible Toggle)

Place `<meta name="theme-color" content="#0a0e14">` directly **above** this inline `<script>` in `<head>` (before stylesheets, with a CSP nonce or SHA-256 hash under strict CSP) so the right theme and browser chrome color paint on frame 0 without flashing:

```html
<script>
  (() => {
    // Example Obsidian Brand Skin values — replace with your active Brand Skin names & hexes
    const DARK = "obsidian-dark", LIGHT = "obsidian-light";
    let mode = "system";
    try { mode = localStorage.getItem("riftspec-theme") || "system"; } catch {}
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
1. Wrap `localStorage.setItem(...)` in `try/catch`.
2. Add `document.documentElement.classList.add("theme-switching")`, swap `data-theme`, `colorScheme`, and `<meta name="theme-color">`, force reflow (`void document.documentElement.offsetHeight`), then remove `theme-switching`.
3. Update `aria-pressed` and an `aria-live="polite"` status message.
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
| Custom `.btn` state overrides inside `@layer components` | Place button-state overrides in `@layer utilities` and use `min-h-11 md:min-h-8` | DaisyUI v5.8+ nests `.btn` inside `@layer utilities > @layer daisyui.*`. |
| Applying `3:1` `--ui-control-border` to buttons or icon chips | Reserve `--ui-control-border` for form inputs/checkboxes/radios/dialogs | Keeps non-form chrome visually quiet while meeting WCAG 1.4.11. |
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
Open with `dialog.showModal()`. Close on backdrop click (`if (e.target === dialog) dialog.close("cancel")`), and on `close` return focus to the trigger button.

### Segmented Control: Full ARIA Tabs vs. Mode Toggle
Use `role="tablist"` ONLY when paired with `role="tabpanel"` panels, roving `tabindex` (`0` active, `-1` inactive), `aria-controls`, and `ArrowLeft`/`ArrowRight`/`Home`/`End` navigation:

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
For a filter or view toggle without dedicated tabpanels, use `role="group"` + `aria-pressed="true|false"` on `<button type="button">` controls.

### Forms, Paste-Friendly Auth/OTP & File Upload Dropzone
```html
<fieldset class="space-y-4">
  <legend class="text-sm font-semibold">Workspace settings</legend>
  <div class="space-y-1.5">
    <label for="ws-email" class="block text-sm font-medium">Alert email</label>
    <input id="ws-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-invalid="true" aria-describedby="ws-email-hint ws-email-err" class="input input-bordered w-full text-base" />
    <p id="ws-email-hint" class="text-xs text-base-content/75">Receives billing and outage alerts.</p>
    <p id="ws-email-err" class="text-xs text-error" role="alert">Enter a valid email address with an @ symbol.</p>
  </div>
  <div class="space-y-1.5">
    <label for="otp-code" class="block text-sm font-medium">6-digit verification code</label>
    <input id="otp-code" name="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" class="input input-bordered w-full max-w-44 font-mono tracking-widest text-base" />
  </div>
  <div class="space-y-1.5">
    <label for="csv-upload" class="block text-sm font-medium">Import records (CSV up to 10 MB)</label>
    <input id="csv-upload" type="file" accept=".csv,text/csv" class="file-input file-input-bordered w-full text-base" />
  </div>
</fieldset>
```
- Keep `<input>`, `<select>`, `<textarea>` at `text-base` (`>= 1rem`) on mobile to prevent iOS Safari focus zoom.
- Never block `paste` on password or OTP inputs (WCAG 2.2 SC 3.3.8).
- Pair any custom drag-and-drop zone with a standard keyboard-reachable `<input type="file">` trigger (WCAG 2.2 SC 2.5.7).

### Sortable Responsive Table (`aria-sort` + Bulk Selection)
```html
<div class="min-w-0 overflow-x-auto rounded-box border border-base-300 bg-base-200" tabindex="0" role="region" aria-label="Deployments table">
  <table class="table table-sm w-full">
    <thead>
      <tr>
        <th scope="col" class="w-10"><input type="checkbox" class="checkbox checkbox-sm" aria-label="Select all deployments" /></th>
        <th scope="col" aria-sort="ascending">
          <button type="button" class="inline-flex items-center gap-1 font-semibold">
            Service
            <!-- Lucide arrow-up SVG (aria-hidden="true") -->
          </button>
        </th>
        <th scope="col" class="text-end">Latency (ms)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><input type="checkbox" class="checkbox checkbox-sm" aria-label="Select api-gateway" /></td>
        <td><button type="button" class="link link-hover font-medium">api-gateway</button></td>
        <td class="text-end font-mono tabular-nums">42</td>
      </tr>
    </tbody>
  </table>
</div>
```

### Code Block + Accessible Copy + Narrow `@container` Cards
- Wrap grid/flex items holding `<pre>` in `min-w-0`; keep short CLI flags unbroken with `whitespace-nowrap`.
- Give every Copy button a unique `aria-label` (`aria-label="Copy install commands"`), check `document.execCommand("copy")` in fallback paths, and announce `"Copied"` or `"Copy failed"` via `aria-live="polite"`.
- On keyboard tab/inspector switches (`event.detail === 0`), swap state immediately without decorative transitions.
- Wrap reusable cards in `@container min-w-0`; in 3-column layouts, stack `.ui-icon-chip` above `h3` or place badges beneath `h3` so headers never collide horizontally.
