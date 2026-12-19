# Core 2 — Operability & Multi-Modal Inputs

Grounded in WCAG 2.2 (*Operable* + *Understandable* auth criteria), ISO 9241-110 (*Controllability*), and Apple HIG / Material Design 3 input diversity. Every interface must work cleanly regardless of which input device or assistive technology the human uses.

---

## 1. Multi-Modal Floors (Zero Single-Input Traps)

- **Every action must be reachable without a mouse:** Every interactive control that responds to click or hover must be reachable and operable via keyboard (and screen reader / switch control on GUI platforms, or non-interactive flags on CLI).
- **Never hide essential actions behind hover:** Hover states may reinforce affordance or preview secondary hints, but critical actions (delete, edit, copy, menu triggers) must remain discoverable and operable on touch screens and keyboard-only sessions. Gate hover-only visual enhancements behind fine-pointer capability checks (such as `@media (hover: hover)` on Web).
- **Single-pointer alternatives to dragging (WCAG 2.2 SC 2.5.7):** Any feature operated by dragging (reordering lists, Kanban cards, sliders, splitters, map panning, drag-and-drop file upload) must also offer a single-click/tap and keyboard alternative (move up/down buttons, arrow keys, numeric input, or a standard file picker button).
- **No gesture-only actions:** Swipe-to-delete, pinch, long-press, or multi-finger gestures are accelerators only—never the sole way to trigger an operation.

---

## 2. Target Sizing & Physical Ergonomics

- **Touch / coarse-pointer floor:** Make touch and mobile targets at least **`44×44px`** (`44pt` iOS / `48dp` Android) with clear spacing so adjacent destructive and safe actions cannot be fat-fingered.
- **Fine-pointer desktop density (WCAG 2.2 SC 2.5.8):** Match control size to the active input modality rather than applying touch dimensions globally—keep dense desktop inline links, pills, and card actions compact and proportional while never dropping interactive target size below **`24×24px`** (or equivalent spacing clearance).
- **Avoid accidental activation:** Separate destructive controls from primary submit/confirm buttons, and fire primary actions on pointer-up / release (or clean activation) so users can slide off a mis-tap to cancel.
- **Respect device geometry:** Never trap primary actions under mobile browser bars, OS home indicators, notches, or virtual keyboards.

---

## 3. Focus Choreography & Keyboard Efficiency

- **Visible, high-contrast focus indicator:** Never remove focus outlines without supplying an unmistakable high-contrast replacement (`>= 3.0:1` against adjacent surfaces).
- **Logical focus order:** Tab / focus order must match visual reading order (including RTL layouts). Never use positive `tabindex` (`> 0`) to paper over broken DOM or layout order.
- **Focus Not Obscured (WCAG 2.2 SC 2.4.11):** Sticky headers, floating toolbars, cookie/status banners, and bottom bars must never cover the currently focused element when navigating by keyboard (reserve scroll padding/margins equal to sticky bar height).
- **Focus trapping & restoration:** Modal dialogs, sheets, and command palettes must trap focus inside the active overlay while open, dismiss cleanly on `Escape`, and restore focus to the exact trigger element that opened them on close.
- **Composite controls:** Grouped controls (tabs, menus, radio groups, toolbars, grids, trees) should act as a single Tab stop using arrow keys (`ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`, `Home`/`End`) to move within the group (roving focus).
- **Shortcut discipline:** Support standard platform shortcuts first (`Undo`, `Save`, `Find`, `Close`, `Escape`) and never hijack browser/OS shortcuts or single-letter shortcuts while a text input has focus.

---

## 4. Assistive Tech & Accessible Authentication

- **Semantic roles, names & states:** Every control exposes its role, an explicit accessible name (never unlabeled icon-only buttons or identical repeated `"Copy"`/`"Edit"` labels without item context), and live state (`selected`, `expanded`, `pressed`, `invalid`, `busy`).
- **Live announcements:** Route dynamic status updates (saved, copied, filter result count, async error) to polite live regions; reserve assertive alerts strictly for urgent blocking errors.
- **Accessible Authentication (WCAG 2.2 SC 3.3.8):**
  - Never block pasting into password, email, or one-time-code fields.
  - Support password managers and OS autofill via semantic input types and autocomplete hints (`username`, `current-password`, `new-password`, `one-time-code`).
  - Avoid cognitive puzzles or memorized-character transcription tests as the only login path.
- **No Redundant Entry (WCAG 2.2 SC 3.3.7):** Never force users to re-type information they already entered earlier in the same multi-step flow—auto-populate or let them select previously supplied values.
