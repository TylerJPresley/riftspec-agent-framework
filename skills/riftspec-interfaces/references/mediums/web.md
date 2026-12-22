# Medium Adapter — Web & Mobile Web

Load alongside `references/core/*` whenever building browser-rendered websites, documentation portals, web applications, or PWAs. For hybrid desktop apps (Electron / Tauri), pair this with [desktop.md](desktop.md). For Tailwind CSS v4 + DaisyUI v5 specifics, also load [../stacks/tailwind-daisyui.md](../stacks/tailwind-daisyui.md).

---

## 1. HTML Semantics, Document Head & Discoverability

- **Document boilerplate:** `<html lang="en">` (or target BCP-47 tag) and `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` (never set `user-scalable=no` or `maximum-scale=1`).
- **Semantic landmarks & headings:** Exactly one `<main>`, one `<h1>` per route, sequential headings (`h1 → h2 → h3`, zero skipped levels), `<header>`, `<nav aria-label="...">` with `aria-current="page"`, and `<footer>`. Include a focus-revealed skip link (`<a href="#main">Skip to main content</a>`).
- **Route metadata & SEO:** Unique `<title>` (`<= 60 chars`, route-specific first), plain-prose `<meta name="description">` (`120–155 chars`), `<link rel="canonical" href="...">`, SVG favicon + `180×180` `apple-touch-icon` + `manifest.webmanifest`, and `<meta name="theme-color">` synced to dark/light mode.
- **Social cards & structured data:** Open Graph (`og:title`, `og:description`, `og:type`, `og:url`, `og:image` `1200×630` + `og:image:alt`) and `twitter:card` (`summary_large_image`). Confirm OG image URLs return HTTP `200` and version the filename (`og-card-v2.png`) whenever replacing a live card so social CDN caches bust cleanly. Add valid `<script type="application/ld+json">` on public landing/docs/article pages, plus `robots.txt`, `sitemap.xml`, and custom `404`/`500` pages preserving site nav.

---

## 2. Browser Inputs, Mobile Web & WCAG 2.2 Mechanics

- **Responsive viewports & safe areas:** Use dynamic viewport units (`min-h-dvh` / `min-h-svh`, never `100vh`) so mobile browser chrome does not clip bottom actions; apply `env(safe-area-inset-bottom)` / `env(safe-area-inset-top)` on fixed bars and bottom sheets. Prevent iOS Safari input focus zoom by keeping mobile form controls `>= 1rem` (`16px`), and set `spellcheck="false"` on technical inputs (emails, usernames, URLs, API keys, and codes).
- **Fine vs. coarse pointers:** Wrap hover-only visual lifts or previews inside `@media (hover: hover)` so touch screens never stick in hover state. Keep touch hit targets `>= 44×44px` (`< 768px`) and desktop targets `>= 24×24px` (WCAG 2.2 SC 2.5.8).
- **Focus Not Obscured (WCAG 2.2 SC 2.4.11):** Set `scroll-margin-top` (and `scroll-padding-top` on `html` / scroll containers) equal to sticky header height + `1rem` so anchor jumps and keyboard Tab navigation never land behind sticky bars.
- **Overlays & native primitives:** Prefer native `<dialog>` with `showModal()` (built-in focus trap, `inert` background, `Escape` close), the native HTML Popover API (`popover` / `popovertarget`) for non-modal menus and popovers, and `overscroll-behavior: contain` on scrollable drawers/sheets. On `< 640px`, prefer bottom sheets for action menus/filters over tall centered modals.
- **Auth & passkeys:** Support paste, password managers, and WebAuthn/Passkeys (`autocomplete="username webauthn"`, `one-time-code`) natively alongside standard credentials.
- **Hover/focus content (WCAG 1.4.13):** Tooltips/popovers must open on focus as well as hover, stay open while the pointer moves over them, and dismiss on `Escape`.
- **Reflow & zoom:** Zero horizontal page overflow down to `320px` width (WCAG 1.4.10 — set `min-width: 0` / `min-inline-size: 0` on **every** flex and grid ancestor down to any horizontal scroll wrapper holding `<pre>` or `<table>`, not just the outer layout column, and verify `document.documentElement.scrollWidth <= window.innerWidth` at `320px`, `768px`, `1280px`, and `1440px` in a live headless browser), clean layout at `200%` text zoom (WCAG 1.4.4 — never hardcode `html { font-size: 16px }`), and `@media (forced-colors: active)` border fallbacks for shadow-bordered surfaces.

---

## 3. Core Web Vitals, Media & Internationalization

- **CWV targets (p75 mobile):**
  - **LCP `<= 2.5s`:** Preload hero media (`fetchpriority="high"`), never lazy-load above-the-fold images, and compile CSS at build time (**never ship runtime CSS JIT compilers like `@tailwindcss/browser` to production**).
  - **CLS `<= 0.1`:** Declare explicit `width`/`height` or `aspect-ratio` on images, videos, embeds, skeletons, and animated demo panels; match self-hosted `.woff2` fallback metrics (`size-adjust`, `ascent-override`, `descent-override`) or use system-first stacks.
  - **INP `<= 200ms`:** Use `defer`/`type="module"`, yield long tasks, animate only compositor properties (`transform`, `opacity`), and never apply `filter: blur()` to full containers.
- **Responsive & dark/light media:** Serve AVIF/WebP via `<picture>` or `srcset` + `sizes`, use `loading="lazy" decoding="async"` below the fold, adapt bright screenshots for dark mode via `<source media="(prefers-color-scheme: dark)">` (never blind `filter: invert()` on photos), and set meaningful `alt` (`alt=""` for decorative media).
- **RTL & print hygiene:** Prefer CSS logical properties (`margin-inline-start`, `padding-inline-end`, `inset-inline-start`, `text-start`) so `dir="rtl"` works cleanly. Wrap timestamps in `<time datetime="...">`. On docs/articles/invoices, add `@media print` rules hiding sticky navs/drawers, using crisp dark ink on white, and setting `break-after: avoid` on headings.

---

## 4. Security, Privacy & Browser Verification Loop

- **DOM XSS & link safety:** Use `textContent` for untrusted strings (never raw `innerHTML`), allowlist dynamic `href`/`src` schemes (`https:`, `http:`, `mailto:`, relative paths — block `javascript:` and `data:`), and add `rel="noopener noreferrer"` on `target="_blank"` links.
- **CSP, SRI & progressive enhancement:** Avoid inline event handlers (`onclick=`), require exact version pins + `integrity="sha384-..." crossorigin="anonymous"` on any third-party CDN asset, document CSP nonce/hash requirements for pre-paint anti-FOUC theme scripts, and keep core content/navigation/forms functional before JS hydrates.
- **Web Evidence Pack (see [../core/verification-and-review.md](../core/verification-and-review.md)):**
  - Capture rendered PNGs at **`1440×900`**, **`768×1024`**, **`375×812`**, and **`320×568`** in **both dark and light modes** (via Playwright `npx playwright screenshot`, headless Firefox `firefox --headless --window-size=1440 --screenshot`, or headless Chromium) across key routes and interactive states.
  - Verify across at least two rendering engines (Chromium + Gecko/Firefox, plus WebKit/Safari for `dvh`, `backdrop-filter`, and sticky scroll quirks) and inspect every screenshot visually before review.
