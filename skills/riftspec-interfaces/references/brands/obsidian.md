# Web Medium (`web`) Brand Skin — Obsidian (Dark & Light)

This is the **Web medium (`web`)** Axis 3 default brand skin, built on top of [../../assets/foundation.css](../../assets/foundation.css). Use it whenever a Web project uses the **Obsidian Dark / Light** identity or supplies no brand of its own. Override or replace this skin via Precedence Tier 2 on client or custom brands without changing `references/core/*`, `references/mediums/*`, or `references/stacks/*`.

Drop-in theme stylesheet: [../../assets/obsidian-daisyui-theme.css](../../assets/obsidian-daisyui-theme.css) (`data-theme="obsidian-dark"` default + `data-theme="obsidian-light"` toggle + `@media (prefers-color-scheme: light)` no-JS fallback).

---

## 1. Obsidian Palette & Elevation Ladder (WCAG 2.1 AA + 1.4.11 Verified)

Every text pair across all 6 dark and 6 light surfaces (`base-100`, `base-200`, `base-300`, `hero-bg`, `action-bg`, `code-bg`), every `.tok-*` syntax color on `--ui-code-bg`, and every interactive control border (`--ui-control-border`) is verified automatically by `node scripts/riftspec-interfaces-verify.mjs`.

- **Stepped cool slate-navy dark elevation (`215°–218°`, never pure `#000000`):**
  - Recessed well / code console: `#080c12` (`--ui-code-bg`)
  - Primary page canvas: `#0a0e14` (`--color-base-100`)
  - Elevated panel / workbench: `#111824` (`--color-base-200`)
  - Structural chrome & quiet control frames (`.ui-segmented`, `.ui-icon-chip`, inline `<code>`): `#1e293b` (`--color-base-300`)
  - Secondary outline button & subtle hairline frame: `#2b3a50` (`--ui-border-strong`)
  - Form field & dialog boundary (WCAG 1.4.11 `>= 3:1`, **form inputs/checkboxes/radios/dialogs only**): `#56667c` (`--ui-control-border`, `3.04–3.35:1`)
  - Muted & faint text: `#94a3b8` (`--ui-text-muted`) · `#8799b3` (`--ui-text-faint`, `>= 5.04:1` on every dark surface including `base-300`)
- **Split-complementary semantic accents (foreground-content on semantic-fill, focal points & signals only):**
  - Primary / info (Sky Cyan `198°`): `#06131f` on `#38bdf8` (dark, `8.75:1`) · `#ffffff` on `#075985` (light, `7.56:1`)
  - Secondary / warning (Warm Amber `38°`, `160°` opposite cyan): `#1c1002` on `#f59e0b` (dark, `8.70:1`) · `#ffffff` on `#8a3a0b` (light)
  - Accent (Cool Teal `173°`, bridges primary & success): `#042220` on `#2dd4bf` (dark, `8.99:1`) · `#ffffff` on `#0d6b63` (light)
  - Success (Emerald `158°`): `#052017` on `#34d399` (dark, `8.91:1`) · `#ffffff` on `#065f46` (light, `7.68:1`)
  - Error (Coral / Crimson `0°`): `#240707` on `#f87171` (dark, `6.85:1`) · `#ffffff` on `#b91c1c` (light, `6.47:1`)
- **Light mode parity (`obsidian-light`):** `#ffffff` crisp white page canvas, `#f1f5f9` cool-slate cards/surfaces, alternating `#ffffff` ↔ `#f1f5f9` section rhythm on `.ui-editorial-main` (odd sections invert to `#f1f5f9` canvas with elevated `#ffffff` cards + `--ui-surface-shadow`; `.ui-action-band` callout bands use glacier sky `#e5f1fc` with crisp sky hairlines and elevated `#ffffff` cards; bold architectural/scenic dark heroes keep `data-theme="obsidian-dark"` scoped directly onto their `<section>` so dark components stay crisp against the bright light body), `#e6edf5` recessed code wells, `#dfe7f2` default light hero ground, `#dce4ef` / `#a3b3c6` structural & button hairlines, `#697b93` form-field & dialog borders (`>= 3:1` WCAG 1.4.11 across all light surfaces), `#3d4d63` muted text, `#46556b` faint text (`>= 4.5:1` on every light surface including `base-300`). Keep `<meta name="theme-color">` synced to `#0a0e14` (dark) / `#ffffff` (light).

---

## 2. Surface Depth, Syntax Highlighting & Typography

- **Flat-modern finish with shadow-as-border tactility:** Set `--depth: 0; --noise: 0;` in DaisyUI themes. Use translucent ring shadows (`0 0 0 1px var(--ui-ring)`) + `1px` top specular highlights (`inset 0 1px 0 var(--ui-specular)`) on `.ui-workbench` and `.ui-surface`, keeping `border: 1px solid transparent` so Windows High Contrast (`forced-colors: active`) still renders crisp boundaries.
- **Obsidian IDE syntax tokens:** Never render code, specs, or terminal output as flat monochrome gray—tint tokens cleanly with `.tok-cmd`, `.tok-flag`, `.tok-str`, `.tok-key`, `.tok-comment`, `.tok-pass`, `.tok-fail`, and `.tok-warn` (all verified `>= 5.0:1` on `--ui-code-bg`).
- **System-first font stack with Inter / JetBrains Mono:** `"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif` + `"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`. Respect user browser root font-size preferences (never hardcode `html { font-size: 16px }`).
  - `.ui-h1`: `clamp(2.25rem, 4.6vw, 3.5rem)`, weight `700`, line-height `1.08`, tracking `-0.035em`.
  - `.ui-h2`: `clamp(1.55rem, 2.6vw, 2.15rem)`, weight `700`, line-height `1.18`, tracking `-0.025em`.
  - `.ui-h3`: `clamp(1.15rem, 1.5vw, 1.35rem)`, weight `600`, line-height `1.3`, tracking `-0.015em`.
  - `.ui-h4`: `1rem`, weight `600`, line-height `1.4`.
  - `.ui-prose`: `1rem`, line-height `1.65`, `max-width: 65ch`.
  - `.ui-caption`: `0.8125rem`, line-height `1.5`, `--ui-text-faint`.
  - `.ui-section-head` + `.ui-section-kicker`: pair major page sections with a sentence-case semantic accent kicker (dot + mono label, never tracked-out ALL-CAPS), `.ui-h2` title, concise lead, and a full-width bottom hairline (`border-bottom: 1px solid var(--ui-divider)`) so sections never rely on font size alone.
- **Opt-in editorial hairlines:** Apply `.ui-editorial-main` on marketing/docs `<main>` (or `.ui-section-divided` on individual sections) so hairline dividers stay off Operate-mode app canvases. Never stack double horizontal rules between sections, `.ui-action-band`, or `<footer>`.
- **Intentional surface bands:** Keep main sections on `base-100`; reserve `.ui-action-band` exclusively for functional install/action zones.

---

## 3. Hard Visual Bans

Never introduce any of the following into an Obsidian-themed interface:
- Graph-paper grid lines, dot-matrix backdrops, or `+ +` corner crosshairs behind heroes or headers.
- Cluttered 2×2 SaaS KPI metric grids or vanity stat cards stacked under hero CTAs (a single calm, frosted highlight/metadata strip anchored at the base of a full-bleed scenic hero is fine).
- Spreadsheet-style vertical + horizontal gridlines boxing editorial prose into rigid cells.
- Tracked-out ALL-CAPS eyebrow labels above every section heading, or trailing `→` spam on every button/link.
- Purple/indigo SaaS default gradients (`indigo-500` → `purple-600`).
- Infinite unpausable ambient hero animations (`> 5s` autoplay).

---

## 4. Overriding Obsidian with Your Own Web Brand

1. **Declare the override at Precedence Tier 2:** Name your active Web stack/brand (or link your brand doc/stylesheet) in the project's `AGENTS.md` or design brief. When using a non-DaisyUI stack, also write the 4-line Aesthetic Brief from `references/core/perception-and-motion.md`.
2. **Swap the theme stylesheet cleanly:** Clone [../../assets/obsidian-daisyui-theme.css](../../assets/obsidian-daisyui-theme.css) into your repo, rename `[data-theme="obsidian-dark"]` and `[data-theme="obsidian-light"]` to your brand names (keeping `color-scheme: dark` / `color-scheme: light`), keep all 28 DaisyUI v5 tokens plus the `--ui-*` surface/text/border tokens, and mirror the light tokens inside `@media (prefers-color-scheme: light)`.
3. **Run the same mechanical gate on your override:**
   ```bash
   node scripts/riftspec-interfaces-verify.mjs --theme-css ./path/to/your-brand-theme.css
   ```
   The verifier enforces the exact same balanced braces, 28 DaisyUI v5 tokens, no-JS light fallback parity, and 106 WCAG 2.1 AA + 1.4.11 contrast pairs against your custom brand tokens.
