# Production Web Hygiene & Ship Checklist

Stack-agnostic engineering baseline for shipping real websites and web applications. Verify every applicable item during implementation and Layer 4 QA.

---

## 1. HTML Document Head, SEO & Discoverability

- **Language & viewport:** `<html lang="en">` (or target BCP-47 tag) and `<meta name="viewport" content="width=device-width, initial-scale=1">` (never set `user-scalable=no` or `maximum-scale=1`).
- **Unique metadata per route:** Concise `<title>` (`<= 60 chars`, page-specific first) and `<meta name="description">` (`120–155 chars`, plain prose).
- **Canonical URL:** `<link rel="canonical" href="https://example.com/path/">` to prevent duplicate-indexing across query strings or trailing slashes.
- **Social cards:** Open Graph (`og:title`, `og:description`, `og:type`, `og:url`, `og:image` at `1200×630` with `og:image:alt`) and `twitter:card` (`summary_large_image`). Confirm the OG image asset actually exists and returns HTTP `200`.
- **Favicons & manifest:** SVG favicon (`<link rel="icon" type="image/svg+xml" href="/favicon.svg">`), PNG fallback / `apple-touch-icon` (`180×180`), `manifest.webmanifest`, and `<meta name="theme-color">` synced to dark/light mode.
- **Structured data:** Add valid `<script type="application/ld+json">` (`WebSite`, `SoftwareApplication`, `Article`, or `Organization`) on public marketing/docs/article routes where appropriate.
- **Crawler & recovery files:** Ship `robots.txt`, `sitemap.xml` (for multi-page public sites), and helpful custom `404` / `500` pages that preserve site navigation and offer a clear path home.
- **Semantic landmarks:** Exactly one `<main>`, one `<h1>` per page, sequential heading levels (`h1 → h2 → h3`, no skipped levels), `<header>`, `<nav aria-label="...">`, and `<footer>`.

---

## 2. Core Web Vitals & Performance Budgets

- **Targets (75th percentile mobile):**
  - **LCP `<= 2.5s`:** Preload the hero image (`fetchpriority="high"`), never lazy-load above-the-fold media, avoid render-blocking third-party scripts, and never ship runtime CSS compilers (such as `@tailwindcss/browser`) to production.
  - **CLS `<= 0.1`:** Always declare explicit `width` + `height` (or CSS `aspect-ratio`) on images, videos, embeds, and skeletons; match webfont fallback metrics (`size-adjust`, `ascent-override`, `descent-override`) or use `font-display: optional` for non-critical faces.
  - **INP `<= 200ms`:** Defer non-critical scripts (`defer`/`type="module"`), yield long tasks on main thread, animate only compositor properties (`transform`, `opacity`), and avoid `filter: blur()` or layout thrashing on large containers.
- **Asset hygiene:** Keep initial critical CSS/JS lean, subset and self-host webfonts (`.woff2`), inline small UI icons as crisp SVGs rather than importing multi-megabyte icon font packs.

---

## 3. Responsive & Dark/Light Media

- **Modern formats & responsive sizing:** Serve AVIF/WebP with `<picture>` or `srcset` + `sizes` so mobile does not download `2400px` desktop assets.
- **Decoding & framing:** Use `loading="lazy" decoding="async"` below the fold, `fetchpriority="high"` on the hero LCP image, and `object-cover` inside an `aspect-ratio` wrapper to prevent distortion.
- **Dark/light media adaptation:** Use `<picture>` with `<source media="(prefers-color-scheme: dark)" ...>` (or theme-switched screenshots/SVGs) so bright white screenshots do not glare on dark pages; avoid slapping blind `filter: invert()` on photography.
- **Broken-image resilience:** Provide meaningful `alt` text (empty `alt=""` for purely decorative images) and a neutral surface background on image containers so loading or failed images degrade gracefully.

---

## 4. Accessibility Beyond Text Contrast

- **Non-text contrast (WCAG 2.1 SC 1.4.11):** Form field boundaries (`<input>`, `<select>`, `<textarea>`, checkboxes, radios), modal dialog frames, and focus rings must achieve **`>= 3.0:1`** contrast against adjacent backgrounds. Do not force heavy `3:1` wireframe borders onto text-labeled secondary buttons, decorative icon chips, or segmented containers whose labels/active fills already provide clear visual identity.
- **Never signal by color alone (WCAG 1.4.1):** Pair error, warning, success, diff, and chart colors with icons, patterns, or explicit text labels (`PASS`, `FAIL`, `Required`).
- **High-contrast & forced colors:** Support `@media (forced-colors: active)` so shadow-only borders (`border: 0; box-shadow: ...`) fall back to `1px solid transparent` (rendered by Windows High Contrast) and active states remain distinguishable.
- **Target sizes & zoom:** `>= 44×44px` on touch/mobile (`< 768px`), `>= 24×24px` desktop minimum (WCAG 2.2 SC 2.5.8), readable reflow at `320px` width without horizontal scrolling (WCAG 1.4.10), and clean layout at `200%` browser text zoom (WCAG 1.4.4 — never hardcode `html { font-size: 16px }` in pixels).
- **Hover/focus content (WCAG 1.4.13):** Tooltips and hover popovers must be **dismissible** (`Escape`), **hoverable** (pointer can move onto the content), and **persistent** until dismissed—and never hide essential actions behind hover on touch devices.

---

## 5. Internationalization, RTL & Print Hygiene

- **CSS logical properties:** Prefer `margin-inline-start` (`ms-*`), `padding-inline-end` (`pe-*`), `inset-inline-start` (`start-*`), and `text-start` over physical `left`/`right` so `dir="rtl"` works cleanly.
- **Text expansion tolerance:** Allow `30–40%` longer labels for translated locales—avoid `whitespace-nowrap` on long prose buttons or tight fixed-width boxes without overflow handling.
- **Locale-aware data:** Format dates/numbers with `Intl.DateTimeFormat` / `Intl.NumberFormat` and wrap timestamps in `<time datetime="2026-01-15">`.
- **Print styles (`@media print`):** For docs, invoices, reports, and articles, hide sticky navbars, drawers, and interactive toolbars; switch to high-contrast ink on white; avoid splitting headings from following paragraphs (`break-after: avoid`).

---

## 6. Frontend Security, Privacy & Progressive Enhancement

- **DOM XSS hygiene:** Populate untrusted strings with `textContent` (never `innerHTML`); sanitize rich HTML through a vetted sanitizer if required; validate dynamic `href`/`src` URLs against an allowlist (`https:`, `http:`, `mailto:`, relative paths—reject `javascript:` and `data:`); add `rel="noopener noreferrer"` on `target="_blank"` links.
- **CSP & SRI:** Avoid inline event handlers (`onclick="..."`); pin exact versions and include `integrity="sha384-..." crossorigin="anonymous"` on any third-party CDN asset; document CSP nonce/hash requirements for any inline anti-FOUC theme script.
- **Privacy & third-party restraint:** Prefer self-hosted fonts and privacy-respecting or cookieless analytics; never inject third-party trackers or marketing pixels without explicit owner consent.
- **Progressive enhancement & browser baseline:** Core content, navigation links, and forms should remain readable and usable even before JS hydrates or if JS fails; verify rendering across at least two engines (Chromium + Gecko/Firefox, plus WebKit/Safari for `dvh`, `backdrop-filter`, and sticky/scroll quirks).
