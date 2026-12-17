---
name: riftspec-webkit
description: "Design, build, and audit production websites and web applications with a layered, zero-dependency skill stack: Layer 0 execution order and conflict tie-breakers, Layer 1 human UX, visitor modes, IA, async states, and multi-viewport screenshot critique, Layer 2 brand-neutral Tailwind CSS v4 + DaisyUI v5 foundation and accessible component recipes, Layer 3 swappable Obsidian dark/light brand skin verified across 106 WCAG 2.1 AA + 1.4.11 contrast pairs, and Layer 4 production web hygiene and SHA-256 pinned upstream QA references. Use when designing, building, redesigning, styling, or auditing web UI; not for non-web CLI or backend-only tasks."
license: "MIT"
compatibility: "Plain Markdown and CSS; verification and optional upstream sync scripts in scripts/ need Node.js 20+"
metadata:
  version: "0.1.0"
---

# Riftspec Webkit (Layered AI Web Design Skill Stack)

Intent: separate human UX, visual direction and motion, CSS/component mechanics, swappable brand skinning, and independent QA into clean progressive layers so AI coding agents ship deliberate, accessible web interfaces instead of templated defaults.

## Files

Load each reference or asset when its layer comes up, and no sooner.

| Path | Layer | Load when |
|---|---|---|
| `references/ux-content-architecture.md` | Layer 1 — UI / UX | Always first: visitor modes (*Persuade / Read / Operate*), IA, async states, and mandatory multi-viewport screenshot critique (`1440px`, `768px`, `375px`, `320px`). |
| `references/tailwind-daisyui.md` | Layer 2 — Foundation | Building with Tailwind CSS v4 + DaisyUI v5: CSS layer hygiene, v4→v5 guardrails, `@container`/`dvh`/RTL, Lucide 1.75px SVGs, and theme-token SVG diagrams. |
| `references/tailwind-daisyui-recipes.md` | Layer 2 — Foundation | Writing interactive markup: anti-FOUC theming, sticky header, native `<dialog>`, ARIA tabs, forms, responsive tables, and copy buttons. |
| `assets/foundation.css` | Layer 2 — Foundation | Brand-neutral CSS foundation stylesheet (drop-in base for any DaisyUI v5 theme). |
| `references/obsidian-theme.md` | Layer 3 — Branding | Using the swappable Obsidian Dark / Light brand skin (palette, elevation ladder, IDE syntax tokens, typography scale, hard visual bans). Skip or swap on client brands. |
| `assets/obsidian-daisyui-theme.css` | Layer 3 — Branding | Drop-in Obsidian Dark / Light DaisyUI v5 stylesheet (106/106 WCAG 2.1 AA + 1.4.11 verified). |
| `references/web-hygiene.md` | Layer 4 — QA | Auditing any web app before ship: CWV/performance, metadata/SEO, security/CSP/SRI, PWA, print, analytics, and i18n hygiene. |
| `references/upstream/` *(optional)* | Layer 1 & 4 — Upstream | Populated on demand via `scripts/riftspec-webkit-sync-upstream.mjs` from `upstream-lock.json` (`frontend-design`, `emil-design-eng`, `web-design-guidelines`). |
| `scripts/riftspec-webkit-verify.mjs` | Tooling | Verifying skill frontmatter, Markdown links, personal-path hygiene, `upstream-lock.json`, CSS braces, 28 DaisyUI v5 tokens, and all 106 WCAG 2.1 AA + 1.4.11 contrast pairs. |
| `scripts/riftspec-webkit-sync-upstream.mjs` | Tooling | Fetching or `--check`ing the 3 SHA-256 pinned upstream design/QA references into `references/upstream/`. |
| `LICENSE` | — | Never: MIT. |

---

## 1. Execution Order (Layers 1 → 4)

| Step | Layer | Files to Load | Job |
|---|---|---|---|
| **1** | **Layer 1 — UI / UX** | `references/ux-content-architecture.md` (+ optional `references/upstream/frontend-design/SKILL.md`) | Pick visitor mode (*Persuade / Read / Operate*), map scroll/task flow, IA, visual tone, and async states before styling. |
| **2** | **Layer 3 — Brand Skin** | `references/obsidian-theme.md` + `assets/obsidian-daisyui-theme.css` (or active project brand skin) | Lock palette, typography, elevation hierarchy, and hard visual bans. |
| **3** | **Layer 2 — Foundation & Feel** | `references/tailwind-daisyui.md`, `references/tailwind-daisyui-recipes.md`, `assets/foundation.css` (+ optional `references/upstream/emil-design-eng/SKILL.md`) | Build accessible, responsive markup, anti-FOUC theming, overlays, forms, and tactile micro-interactions. |
| **4** | **Layer 4 — QA & Visual Loop** | `references/web-hygiene.md` (+ optional `references/upstream/web-design-guidelines/SKILL.md`) | Audit accessibility, CWV budgets, SEO/metadata, security/CSP, and multi-viewport screenshots (`1440px`, `768px`, `375px`, dark + light). |

---

## 2. Precedence Ladder (Highest Wins)

When two guides give conflicting advice, resolve strictly in this order:

1. **WCAG 2.1/2.2 AA & Security Hard Limits** (contrast `>= 4.5:1` text / `>= 3:1` UI controls, `forced-colors`, `prefers-reduced-motion`, XSS/CSP/SRI) override every visual or motion preference.
2. **Project Brief & Active Layer 3 Brand Skin** (palette, typography, visual bans) override generic Layer 1 aesthetic defaults.
3. **Active Layer 2 Foundation Guardrails** (CSS layers, component ARIA, compositor-only swaps) override generic examples.
4. **Layer 1 UX & Motion Principles** (`ux-content-architecture.md`, `frontend-design`, `emil-design-eng`) govern layout, copy, and interaction craft.
5. **Layer 4 Style Preferences** (`web-design-guidelines` conventions not tied to a11y/security) apply only when higher layers are silent.

---

## 3. Explicit Tie-Breakers for Known Cross-Skill Conflicts

- **Heading & Button Casing:** Default to **Sentence case** for headings, labels, and buttons (`"Save changes"`, `"Build with confidence"`) unless the active Layer 3 brand guide explicitly mandates Title Case. Never mix styles on one page.
- **Typography:** When an active Layer 3 brand skin specifies a font stack (such as `obsidian-theme`'s system-first stack), follow Layer 3. Otherwise self-host subsetted webfonts with metric-matched fallbacks (`size-adjust`) to prevent CLS.
- **Blur Transitions:** Never apply `filter: blur()` to full containers, cards, or panel swaps (use compositor-only `opacity` + `transform`). A subtle `filter: blur(<=2px)` micro-swap is allowed **only** on tiny icon or 1-word label crossfades where compositing cost is negligible.
- **Entrance Stagger & Ambient Motion:** Never add unprompted scroll-triggered fade-and-slide-up reveals on page sections. Any ambient or looping motion lasting `> 5s` alongside readable content must be static by default or paired with a visible pause/hide control (WCAG 2.2.2) and disabled under `prefers-reduced-motion: reduce`.
- **Height Animations:** Never animate `height` or `width` directly. Use `grid-template-rows: 0fr → 1fr`, `clip-path`, or `transform: scaleY()`.
- **Line-Length Measure:** Target **`60–68ch`** (`65ch` default) for body prose, and never exceed `80ch`.
- **Framework Syntax Translation:** Upstream `emil-design-eng` and `web-design-guidelines` show React/Next.js snippets (`htmlFor`, `spellCheck={false}`, `motion/react`, `nuqs`). When building vanilla HTML, Astro, Vue, Svelte, or server-rendered apps, translate those patterns into native HTML/CSS/JS equivalents (`for`, `spellcheck="false"`, native `<dialog>`, CSS transitions, `URLSearchParams`) rather than emitting React JSX attributes.
