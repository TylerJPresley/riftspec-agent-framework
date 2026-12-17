# Human-Centered UX & Content Architecture (Layer 1)

Run this guide **first**—before visual styling, motion craft, CSS/component implementation, branding, or QA audits. It is completely stack-agnostic and brand-agnostic.

Before shipping any production site or web application, also verify the stack-agnostic production checklist in [web-hygiene.md](web-hygiene.md).

---

## 1. Pick the Visitor Mode First

Match composition ambition to what the human came here to do:
- **Persuade** (homepage, landing page): The visitor decides and acts. Open with a 1-line hook, one unmistakable primary action, and a **working demonstration of what only this product proves**. Avoid falling into the generic template of *split hero (copy left, box right) + row of equal cards*—earn the composition from the product's world.
- **Read** (docs, deep-dive pages, architecture guides): The visitor wants clear comprehension. Stable hierarchy, scannable progression, real code/diagrams, and clean navigation lead.
- **Operate** (apps, dashboards, tools): The visitor completes a task. Open directly on the workspace with predictable density, clear actions, and honest loading/empty/error states.

---

## 2. Human Journey & Show-Don't-Tell Balance

Before sketching any layout, answer four plain questions:
1. **Who just arrived, and what frustration do they already recognize?**
2. **What jargon stays off Viewport 1?** Keep internal script filenames, flag matrices, and dense error tables off the homepage hero until the visitor understands the core value.
3. **How do we *Show* instead of *Tell* in the hero?** Never swing from a cluttered spec dump to a box full of explanatory paragraphs. The hero visual must let the visitor **see the product working in 3 seconds**—a crisp, syntax-colored real artifact, live before/after toggle, or clear interactive proof with minimal prose around it.
4. **What single question does each scroll depth answer?**
   - **Viewport 1:** What is this, why does it matter, and what does it actually look like in action? (Plus a frictionless primary action—e.g., copyable command or direct route.)
   - **Recognition:** Do you understand the exact failure mode I hit?
   - **Mental Model:** How does this work in 3–5 clear steps or pieces?
   - **Self-Selection:** Which path fits me?
   - **Proof & First Step:** Does it hold up for real, and how do I try it in 2 minutes?

---

## 3. Information Architecture, Navigation & Cognitive Load

- **3-second squint test:** Blur your eyes on a viewport—can you instantly spot the #1 focal point, #2 support, and reading order? If every element has the same border, weight, and size, hierarchy failed.
- **Proximity before containers:** Group related items tightly and separate distinct sections with generous vertical whitespace (`4.5rem–6rem`) before reaching for borders or boxes. Never nest cards inside cards.
- **Short, punchy prose:** Cut filler ruthlessly. 1–2 sentences (`60–68ch` optimal measure, never `> 80ch`) per explanatory block. Say it once—never repeat a heading in the intro sentence below it.
- **Navigation patterns matched to depth:**
  - **Active state:** Always mark the current route with `aria-current="page"` and a visible non-color indicator (weight, underline, or background pill).
  - **Deep hierarchies (`>= 3` levels):** Add `<nav aria-label="Breadcrumb">` with `aria-current="page"` on the current item.
  - **Long docs (`Read` mode):** Pair a sticky left section nav with a right-rail "On this page" TOC highlighting the active heading.
  - **Large lists:** Prefer **pagination** for lookup/admin tables (bookmarkable URLs, predictable footer reach); use **Load more** for feeds; reserve infinite scroll only for ephemeral streams with a visible end state and no essential footer links.
  - **Search / Command Palette (`Cmd+K` / `Ctrl+K`):** Debounce remote queries (`150–250ms`), announce result counts via `aria-live="polite"`, and provide a helpful zero-results state (suggested queries or reset filter button).
  - **Footer IA:** Group secondary links into 2–4 clean columns on large screens without repeating the entire sitemap; keep copyright and legal/status links single-row on desktop.
- **Match layout to cognitive job:**
  - *Before vs. After* → clean contrast or interactive toggle showing one clear delta.
  - *System flow* → schematic theme-token diagram (3–5 clear nodes) + short captions.
  - *Sequence / workflow* → directional progression or stepper.
  - *Helping someone choose* → 1-click guided selector or crisp 2-option comparison.
  - *Philosophy / origin / honest limits* → open editorial typography (no boxed SaaS cards).
  - *Lookup reference* → clean scannable table with aligned columns.

---

## 4. App & Dashboard UX Baseline (Operate Mode)

- **Task-first canvas:** Open directly on the user's highest-frequency task or live state—never bury core actions behind banners or deep menus.
- **Clear spatial hierarchy:** Persistent navigation on left/top, primary workspace center, contextual detail/actions in a focused drawer or side panel.
- **Async & feedback state taxonomy:**
  - **Loading (`< 150ms`):** Show nothing (avoid flash of spinners). **`150–300ms+`:** Show layout-stable skeletons matching final geometry (zero CLS). **`> 3s`:** Add progress text or cancel option.
  - **Optimistic UI:** Apply instant feedback for low-risk toggles/stars/reorder, and automatically roll back with an inline error notice if the server rejects it.
  - **Partial failures:** Isolate failing widgets behind per-panel error boundaries with a local **Retry** button—never crash the entire page when one panel fails.
  - **Offline / reconnecting:** Display a persistent non-blocking top banner when `navigator.onLine` drops or sync queues, and disable destructive server-only actions cleanly.
  - **Empty states:** State what belongs here and offer one primary creation action (or a **Clear filters** button for zero-result filters).
  - **Feedback channel matrix:**
    - *Inline error/helper:* Field validation, form errors, local widget failures.
    - *Banner:* System-wide status, offline notice, billing/auth alerts (persistent until resolved).
    - *Toast (`aria-live="polite"`):* Ephemeral confirmations (`"Saved"`, `"Copied"`). Never put critical errors or sole undo actions inside a short auto-dismissing toast.
    - *Modal dialog:* Destructive confirmations, blocking auth/permission gates, or focused sub-tasks requiring explicit dismissal.
- **Safe actions:** Confirm irreversible destructive operations (naming the exact target item) or provide timed undo; keep verbs consistent across button and confirmation (`Save changes` → `Saved`).

---

## 5. Mandatory Render → Screenshot → Distill & Polish Loop

Never declare a UI finished from source code alone. Models miss mobile grid blowouts, tablet nav crunches, clipped code lines, dark/light contrast flaws, and visual clutter when coding blind.

1. **Render & capture real pixels across viewports & themes:**
   - Capture **Desktop (`1440×900`)**, **Tablet (`768×1024`)**, and **Mobile (`375×812`)** across key routes in **both light and dark themes** (plus open drawers, active tabs, and error states).
   - Cross-platform capture options:
     - **Playwright (Linux / macOS / Windows, supports dark+light emulation & interactive states):** `npx playwright screenshot --viewport-size="1440,900" --full-page <url> shot-desktop.png` (and `--viewport-size="768,1024"`, `--viewport-size="375,812"`, `--color-scheme=light|dark`).
     - **Headless Firefox (Linux / macOS `/Applications/Firefox.app/Contents/MacOS/firefox` / Windows `firefox.exe`):** `firefox --headless --window-size=1440,900 --screenshot shot-desktop.png <url>`.
     - **Headless Chromium / Chrome:** `chromium --headless=new --window-size=1440,900 --screenshot=shot-desktop.png <url>`.
   - Inspect the rendered PNGs directly with your image-reading tool.
2. **Run a ruthless `Distill` & `Polish` pass on what you actually see:**
   - **Squint test:** Does one focal element clearly dominate Viewport 1?
   - **Cut clutter:** Delete redundant containers, repeated badges, wordy paragraphs, or decorative borders that do not earn their pixels.
   - **Fix optical flaws:** Spot awkward line wraps, misaligned baselines, cramped narrow columns, clipped code/buttons, or uneven vertical rhythm.
   - **Responsive & reflow checks:** Confirm zero horizontal overflow at `375px` and `320px` (WCAG 1.4.10 reflow), legible layout at `200%` browser text zoom (WCAG 1.4.4), clean tablet (`768px`) nav spacing, `>= 44×44px` mobile touch targets, and `>= 24×24px` desktop target floor (WCAG 2.2 SC 2.5.8).
3. **Re-capture screenshots after fixes** to verify the visual improvement before presenting to the user.
