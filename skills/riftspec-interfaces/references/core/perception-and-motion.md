# Core 3 — Perception, Visual Language & Motion

Grounded in WCAG 2.1/2.2 (*Perceivable*), Material Design 3 (*Styles & States*), IBM Carbon (*Token Architecture*), and calm interaction design. Applies across visual mediums (Web, Mobile, Desktop) and maps cleanly to terminal styling on CLI.

---

## 1. Semantic Token Architecture (Brand-Neutral First)

Never hardcode raw hex values into layouts or components. Organize visual values into three layers:
1. **Palette primitives** (raw color ramp, type family, spacing scale — owned by the active Brand Skin).
2. **Semantic roles** (purpose-driven tokens consumed by UI: `canvas`, `surface`, `recessed-well`, `content-primary`, `content-muted`, `border-subtle`, `border-control`, `accent-primary`, `status-success`, `status-warning`, `status-error`, `status-info`).
3. **Component tokens** (only when a specific widget needs an override).

Swapping light/dark themes or replacing an entire client brand should require changing only the token definitions—zero component markup rewrites.

---

## 2. Color, Contrast & Non-Color Signaling

- **Hard contrast floors (WCAG 2.1 AA + SC 1.4.11):**
  - Normal body & UI text: **`>= 4.5:1`** against every surface it sits on (including muted/caption text and syntax-highlighted code tokens).
  - Large text (`>= 24px` regular or `>= 18.66px` bold): **`>= 3.0:1`**.
  - Interactive field boundaries (text inputs, selects, checkboxes, radios, dialog frames) and focus rings: **`>= 3.0:1`** against adjacent backgrounds.
  - Keep non-form decorative chrome (subtle dividers, secondary button outlines with clear text labels, icon chips) quieter than form fields so the interface stays calm rather than wireframe-heavy.
- **Never signal by color alone (WCAG 1.4.1):** Pair every semantic color (error, warning, success, diff addition/deletion, chart series, active tab) with an icon, pattern, weight/underline, or explicit text label (`PASS`, `FAIL`, `Required`, `+`/`-`).
- **Dark & light mode parity:** Neither mode should feel flat or inverted. Use stepped neutral dark surfaces (avoid harsh `#000000` with `#ffffff` glare) and prevent white-washed light modes by giving canvas, containers, alternating section bands, and callouts unmistakable tonal separation—always matching component polarity to its immediate surface polarity (e.g., dark components inside a dark focal band, light components on light surfaces). Adapt bright screenshots or diagrams so they do not blind dark-mode readers.
- **High-contrast / forced-colors resilience:** Surfaces built with subtle shadows or translucent tints must preserve structural borders (`1px solid transparent` on Web; OS semantic outlines on Desktop/Mobile) so high-contrast modes keep boundaries intact.

---

## 3. Visual Hierarchy, Typography & Spatial Rhythm

- **Establish clear elevation, geometry & focal hierarchy:** Combine at most 3–4 elevation levels (recessed well → base canvas → raised surface → overlay/dialog), alternating container and nested-well tones so sibling surfaces never merge flat. Reserve primary accent fills for the single highest-priority CTA per view and active selection states, place hairlines strictly at genuine semantic boundaries with balanced vertical rhythm, and keep nested corner radii concentric (`inner-radius = outer-radius - padding`).
- **Bold, eye-catching heroes (Persuade & Destination surfaces, every brand skin):** Never open a landing page or destination site with a flat text-and-buttons box on an empty canvas. Earn Viewport 1 with an unmistakable visual anchor—either full-bleed editorial artwork/photography (`fetchpriority="high"`, directional contrast scrim protecting `>= 7:1` foreground text contrast) or a live interactive focal workbench—paired with oversized display typography (`clamp(2.5rem, 6vw, 4.5rem)`, tight `-0.03em` to `-0.04em` tracking), a single concise lead sentence, and one unmistakable primary CTA. Separate the hero ground visibly from the regular page canvas in both dark and light modes, and **always match component polarity to hero surface polarity**: light components on light hero grounds, dark components on dark hero grounds (when a light-mode page intentionally uses a dark photographic/scenic hero, scope `data-theme="<dark-theme>"` directly onto that hero `<section>` so light-surface tokens never leak inside it).
- **Generated imagery discipline (when an image tool is available):** Generate bespoke editorial or architectural artwork when atmosphere, sense of place, or hero presence genuinely improves the surface and cleanly licensed real photography is unavailable; skip decorative raster art on pure Operate dashboards/CLIs where live artifacts speak louder. Enforce four hard guardrails on every generated asset: (1) zero text, letters, logos, or fake UI/robots/circuit clichés, (2) cohesive palette whose background tone matches the stage surface (never mask a mismatched background with low opacity or `mix-blend-mode`) with generous negative space for directional contrast scrims, (3) bundled locally as optimized `.webp` with explicit `width`/`height` (`fetchpriority="high"` on hero, never `loading="lazy"` on any media visible in Viewport 1, `loading="lazy"` strictly below the fold) and anchored to the content-rail coordinate system at native/height-locked scale rather than raw viewport-width percentages so artwork stays crisp and stable on ultrawide (`2560px+`) monitors, and (4) clear separation between real photography and editorial illustration.
- **Optical alignment on compact pills & badges:** Set explicit `line-height: 1` (and optical vertical centering when pairing status dots with monospace labels) on compact pills, eyebrow tags, and status badges so inherited `1.5` body line-height never pushes labels visibly above vertical center.
- **When no Brand Skin is active:** Before styling a custom or non-Obsidian project, lock a 4-line Aesthetic Brief: (1) dominant surface + sharp accent temperature, (2) display and body typography character, (3) surface finish (flat hairline, elevated shadow, or crisp border), and (4) the single memorable focal element on the opening screen.
- **Type scale & reading comfort:**
  - Keep body prose at a comfortable measure of **`60–68ch`** (never `> 80ch`) with generous line height (`1.5–1.65`) and tighter heading leading (`1.08–1.25`).
  - Use **tabular numerals** (`tabular-nums`) for tables, KPIs, prices, timers, counters, and version numbers so columns align vertically and live numbers do not jitter.
  - Honor user OS/browser text scaling (`200%+` text zoom / Dynamic Type) without clipping or overlapping text.
- **Iconography discipline:** Pick one consistent icon stroke style (e.g., `1.75px` outline SVGs or native system symbols). Never mix raw Unicode symbols (`✓`, `✗`) or emoji as structural UI icons, and always pair ambiguous icons with visible text labels.

---

## 4. Interaction States & Motion Ethics

- **Complete state matrix:** Every interactive control must visually distinguish **default**, **hover** (fine pointers only), **focus-visible**, **active/pressed**, **selected**, **disabled** (reduced prominence + `not-allowed`/inert behavior), and **loading/busy**.
- **Purposeful motion grammar:**
  - Motion exists to clarify **spatial continuity**, **state transitions**, and **tactile confirmation**—never to slow users down.
  - **Duration budgets:** Micro-feedback (press, toggle, tooltip): **`100–160ms`**; panel/modal/sheet entrance: **`160–240ms`**; exit slightly faster than enter (`~75%`).
  - **Easing & origin:** Ease-out (`cubic-bezier(0.23, 1, 0.32, 1)`) for entrances and user-initiated responses; ease-in for exits; linear only for continuous progress/marquees. Scale popovers, menus, and dialogs subtly from `scale(0.95)` + `opacity: 0` anchored at `transform-origin` toward the trigger—never zoom in from `scale(0)`.
  - **Interruptibility & performance:** Transitions must be smoothly interruptible mid-flight and animate compositor-friendly properties (`transform`, `opacity`)—never animate `height`, `width`, `top`/`left`, or container-wide `filter: blur()`.
  - **Keyboard-instant switching:** When switching tabs or panels via keyboard arrows, snap immediately so rapid navigation feels crisp rather than laggy.
- **Motion safety (WCAG 2.2.2 & `prefers-reduced-motion`):**
  - Honor OS/browser reduced-motion preferences by disabling decorative/ambient motion and switching slides/scales to instant or minimal opacity crossfades.
  - Any ambient or looping motion lasting **`> 5 seconds`** alongside readable content must be static by default or paired with a visible **Pause / Stop** control.
  - Never add unprompted scroll-triggered fade-and-slide-up reveals on page sections.
- **Time-based media accessibility (WCAG 1.2.2 & 1.4.2):** Pair video with captions and audio with transcripts, expose visible play/pause/mute controls, and never autoplay unmuted audio.
