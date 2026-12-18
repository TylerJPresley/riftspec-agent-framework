# Core 6 — Task Patterns & Stateful Lifecycles

Grounded in Apple HIG Patterns, Shopify Polaris, GOV.UK Service Patterns, and ISO 9241-110 (*Error robustness*, *Self-descriptiveness*). Defines how components work together across real-world stateful user flows in Web, Mobile, Desktop, and CLI.

---

## 1. Async, Loading, Partial Failure & Offline States

- **Latency thresholds:**
  - **`< 150ms`:** Show nothing (avoid jarring spinner flashes).
  - **`150ms–3s`:** Show layout-stable skeletons or inline busy indicators matching final geometry.
  - **`> 3s`:** Show explicit progress text (step/count/percentage) and a **Cancel** path where safe.
- **Optimistic UI with honest rollback:** Apply instant local feedback for low-risk reversible actions (bookmarks, toggles, reordering), and roll back automatically with an inline error notice if the server/store rejects the mutation. Never fake success for irreversible financial, security, or destructive operations.
- **Isolated partial failure:** Scope errors to the failing panel or row with a local **Retry** control—never blank the entire screen because one secondary widget timed out.
- **Offline & reconnecting:** Detect connectivity loss cleanly, display a persistent non-blocking status banner, keep read-only cached data usable, queue safe local edits where supported, and disable server-only destructive actions with a clear reason.
- **Concurrency & live-update safety:** On stale-write conflicts (`409`), never silently overwrite another user's or tab's edits—surface clear reload, compare, or overwrite choices. Pause live table/feed auto-refresh while a user is selecting rows or editing inline.

---

## 2. Search, Filtering, Sorting & Bulk Operations

- **Search & command palettes (`Cmd+K` / `Ctrl+K`):** Debounce remote lookups (`150–250ms`), cancel stale in-flight requests so older responses never overwrite newer queries, announce result counts politely, and provide a helpful zero-results state with suggested resets.
- **Shareable / restorable filter state:** Persist active search, sort, page, and filter state in the URL (on Web/deep-linked Mobile) or session state so refresh, back-button, and bookmarking restore the exact view. Display active filters as removable chips plus a 1-click **Clear all**.
- **Pagination vs. Load More vs. Infinite Scroll:**
  - *Lookup / admin tables & search:* **Pagination** (predictable URLs, jumpable pages, reachable footer).
  - *Feeds & catalogs:* **Load more** button (keeps user in control and preserves footer/keyboard sanity).
  - *Ephemeral live streams only:* Infinite scroll with a clear end-of-stream marker and no essential controls trapped below it.
- **Multi-select & bulk actions:** Support range selection (`Shift+Click` on pointer platforms), clear selection count (`"3 selected"`), a contextual bulk action bar showing only actions valid for the selected items, and explicit confirmation when bulk actions are destructive or apply across all pages (not just the current page).

---

## 3. Forms, Wizards, Autosave & Unsaved-Changes Guards

- **Single-column default:** Prefer a single vertical column for forms so scanning flows straight down without zigzag eye paths; place closely coupled short fields (such as City / State / Postal) on one row only when logically paired.
- **Multi-step flows & wizards:** Show total steps and current position, allow stepping back without losing entered values, never ask the user to re-enter previously supplied data (WCAG 2.2 SC 3.3.7), and provide a final review/summary step before irreversible submission.
- **Submit & double-submit safety:** Guard against accidental duplicate submissions while a request is in flight (keep button width stable), focus a top **Error Summary** listing jump links to every invalid field on long forms, and **never wipe entered input** on server error.
- **Autosave vs. explicit save:**
  - *Document/settings workspaces:* Use debounced autosave with a calm persistent status indicator (`Saving…` → `Saved at 14:32` / `Save failed — Retry`).
  - *Transactional/destructive configs:* Use explicit **Save changes** / **Discard** controls and warn before navigating away with unsaved dirty state.

---

## 4. Safety, Authentication & Permission Boundaries

- **Destructive actions:** Either provide immediate **timed undo** for reversible deletes (such as archiving or moving to trash) OR require an explicit confirmation naming the exact target resource (`"Delete production database 'orders-prod'?"`) with the cancel/safe option clearly distinct from the destructive button. Require typed confirmation only for catastrophic, high-blast-radius actions.
- **Session expiry mid-form (`401`):** Never abruptly kick the user to a blank login screen and destroy unsaved form work. Preserve draft input locally (or open an inline re-auth dialog) and resume cleanly after sign-in.
- **Role-based permissions (hide vs. disable):**
  - *Hide* navigation sections or admin surfaces a role can never access or has no reason to know exist.
  - *Disable with an inline explanation* (never an unexplained silent gray button) when a user expects a control to exist but lacks permission or a prerequisite state (`"Only workspace owners can transfer billing"`).
- **Consent & anti-dark-pattern ethics:** Make Accept and Reject consent choices visually symmetric, never pre-check optional marketing or paid add-on boxes, and keep cancellation, unsubscribe, and account-deletion flows as clear and direct as sign-up.

---

## 5. File Transfers & Long-Running Background Jobs

- **File upload lifecycle:** Support both drag-and-drop and a standard file-picker button; state accepted formats and size limits up front; validate type/size client-side before uploading; display per-file progress, cancel, remove, and retry controls cleanly.
- **Long-running async jobs:** Transition clearly through `Queued` → `Running (progress / elapsed)` → `Completed (link to output)` or `Failed (reason + Retry / View log)`. Allow the user to navigate away without cancelling background work unless explicitly warned.

---

## 6. Feedback Interruption Ladder

Choose the **least disruptive** channel that still guarantees the user sees the message:

| Channel | Interruption | Use for | Never use for |
|---|---|---|---|
| **Inline text / badge** | None | Field validation, panel error + Retry, save status, disabled reasons | Global outages |
| **Toast / Snackbar** | Low (ephemeral) | Confirmations (`"Copied"`, `"Changes saved"`) | Critical errors, multi-sentence instructions, or the sole undo path for destructive actions |
| **Persistent Banner** | Medium (non-blocking) | Offline mode, session/billing warnings, degraded service | Routine confirmations |
| **Modal / Blocking Dialog** | High (interrupts flow) | Irreversible destructive confirmation, blocking re-auth, unsaved-changes leave guard | Marketing promos, routine `"Success!"` popups |

---

## 7. Streaming & AI-Assisted UI Patterns

When interfaces stream generated output or orchestrate AI/agent actions:
- **Yielding auto-scroll:** Follow incoming streamed tokens only while the user is anchored at the bottom; stop auto-scrolling immediately if the user scrolls up to read, and show a subtle "Jump to latest" control.
- **Interruptibility & recovery:** Provide a clear **Stop / Cancel** control during generation and clean edit/retry recovery without wiping the user's original prompt.
- **Grounding & human control:** Cite concrete sources or tool outputs alongside generated claims, label draft or uncertain output honestly, and require explicit human approval before executing mutating or irreversible tool actions.
