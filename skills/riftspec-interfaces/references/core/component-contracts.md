# Core 5 — Component Behavior Contracts (Five Canonical Families)

Grounded in W3C WAI-ARIA APG, Apple HIG Components, Material Design 3, and GOV.UK Design System. Defines **what** each interactive primitive must do for the human regardless of whether it is rendered with Tailwind/DaisyUI, SwiftUI, Jetpack Compose, native desktop widgets, or a terminal UI.

---

## 1. Actions (Buttons, Icon Buttons, Split/Menu Buttons, Toolbars)

- **Button vs. Link:** Buttons execute actions or mutate state; links navigate to a URL or route. Never style a navigation link as a destructive button or trigger a state-changing delete from an unguarded link.
- **Clear visual hierarchy:** At most **one primary action** per section, dialog, or toolbar; pair with quiet secondary/ghost actions and reserve danger/error fills for confirmed destructive actions.
- **Icon-only controls:** Always carry an explicit accessible name (`aria-label` / accessibility label) and a clear tooltip or visible label for ambiguous icons.
- **Action menus & toolbars:** Group related commands cleanly; expose menu open/closed state, navigate menu items with arrow keys, close on `Escape` or outside interaction, and restore focus to the trigger.

---

## 2. Selection & Inputs (Text, Choice, Range, Date/Time, Auth, File)

- **Visible persistent labels:** Every input needs a permanently visible label—never rely on placeholder text as the sole label (placeholders vanish as soon as the user types).
- **Match control to cardinality:**
  - *Binary instant setting:* **Switch / Toggle** (takes effect immediately or clearly states pending save).
  - *Multi-select independent options:* **Checkboxes** (support indeterminate/mixed state for select-all).
  - *2–5 mutually exclusive options:* **Radio group** or **Segmented control** (all options visible at a glance).
  - *6–20 options:* Native **Select / Picker**.
  - *20+ options or async lookup:* Filterable **Combobox** with keyboard selection, result announcements, and a clear zero-match message.
  - *Bounded continuous/stepped value:* **Slider** paired with an editable numeric input or stepper (WCAG 2.2 SC 2.5.7 single-pointer/keyboard parity).
- **Date, time, and structured inputs:** Support direct keyboard typing alongside any calendar/time picker; display expected format and timezone explicitly.
- **Auth & OTP fields:** Never disable paste; support autofill (`username`, `current-password`, `new-password`, `one-time-code`) and an accessible show/hide password toggle.
- **One-time secrets & sensitive values:** Display newly created API keys or recovery codes once with a copy button and explicit notice that they will not be shown again; mask secrets and sensitive PII by default everywhere else.
- **Validation timing:** Validate on blur or submit first (do not scold the user mid-keystroke on a fresh field). Once invalid, clear the error immediately on input as soon as the value becomes valid.

---

## 3. Containment & Overlays (Cards, Accordions, Tabs, Dialogs, Sheets, Popovers, Splitters)

- **Cards & containers:** Use cards only for genuinely distinct, scannable objects or interactive surfaces—never wrap plain editorial paragraphs in boxes. Never make an entire card a giant clickable `<div>` containing nested buttons; keep interactive elements semantically distinct.
- **Accordions & disclosures:** Communicate expanded/collapsed state programmatically; use disclosures for supplementary detail, never to hide critical errors or mandatory legal/safety warnings.
- **Tabs vs. view toggles:** Use true tab semantics (`tablist` / `tab` / `tabpanel`) only when switching exclusive panels with arrow-key navigation; use a simple pressed-button toggle group for filters or view modes without separate tabpanels.
- **Modal dialogs & sheets:** Trap focus while open, block background scroll/interaction, close on `Escape` (unless an explicit blocking decision is required) and backdrop click when non-destructive, and return focus to the trigger on close. Use bottom sheets on narrow mobile screens where centered modals crowd the viewport.
- **Popovers & tooltips:** Keep tooltips short, non-interactive, openable on both hover and focus, hoverable, and dismissible with `Escape` (WCAG 1.4.13). Put interactive controls inside a click-triggered popover or menu, never a hover tooltip.
- **Window splitters:** Support both pointer drag and keyboard arrow keys (`Home`/`End` to collapse/restore) with clear min/max pane limits.

---

## 4. Data Presentation & Visualization (Tables, Grids, Trees, Lists, Code, Charts)

- **Tables & interactive grids:** Keep semantic header/cell relationships intact; align text left (start), numbers right (end) with `tabular-nums`; put row actions in explicit buttons (never click-hijacked `<tr>` rows); expose sort direction (`ascending` / `descending` / `none`) on sortable headers; handle narrow screens cleanly via horizontal scroll regions with scroll cues or intentional stacked cards.
- **Trees & hierarchical lists:** Support arrow-key expand/collapse (`ArrowRight`/`ArrowLeft`) and clear visual indentation with expand state announced to assistive tech.
- **Code & terminal blocks:** Use monospace typography, syntax-colored semantic tokens (`>= 4.5:1`), horizontal scroll inside a width-constrained container (never blowing out page width), and uniquely labeled copy buttons.
- **Charts & KPI visualizations:**
  - Use **colorblind-safe categorical/diverging palettes** and pair series colors with direct labels, markers, dash patterns, or interactive legends (never color alone).
  - Always label **axes, units, date range, and timezone**; start bar-chart baselines honestly at zero unless explicitly broken and annotated.
  - Provide an **accessible summary or toggleable data table fallback** so screen-reader and keyboard users can inspect exact numbers.
  - Design explicit **zero-data, sparse-data, and loading states** so empty charts explain what is missing instead of rendering a broken blank box.

---

## 5. Status & Communication (Alerts, Banners, Toasts, Badges, Progress, Meters, Skeletons)

- **Determinate vs. indeterminate progress:** Show a determinate percentage/step counter (`Step 2 of 4`, `42%`) whenever total work is known; reserve indeterminate spinners/bars for short unknown waits (`> 150ms`), adding status text and a cancel path past `3s`.
- **Meters vs. progress:** Use meters for static bounded measurements (disk quota, token budget `3,400 / 5,000`) and progress indicators for active in-flight tasks.
- **Skeletons:** Mirror the final content geometry so replacing the skeleton with real data produces zero layout shift (`CLS = 0`).
- **Badges & status pills:** Keep labels concise (`1–2` words), pair semantic color with icon or explicit text (`PASS`, `Review`, `Overdue`), and never overload a card with 4+ competing badges.
