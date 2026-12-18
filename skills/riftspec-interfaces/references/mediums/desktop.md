# Medium Adapter — Desktop (macOS, Windows, Linux)

Load alongside `references/core/*` when building native desktop apps (AppKit/SwiftUI, WinUI/Fluent, GTK/Qt) or desktop hybrid apps (Electron, Tauri — pair with [web.md](web.md)).

---

## 1. Platform Windowing, Menus & OS Conventions

Respect each operating system's desktop muscle memory:

| Convention | macOS (Apple HIG) | Windows (Fluent / WinUI) | Linux (GNOME HIG / KDE) |
|---|---|---|---|
| **Window controls** | Top-left traffic lights (Close, Minimize, Zoom) | Top-right (Minimize, Maximize/Snap, Close) | Top-right (header bar integrated; respect user WM) |
| **Primary app menu** | Persistent global OS Menu Bar (`App`, `File`, `Edit`, `View`, `Window`, `Help`) | In-window menu bar, command bar, or app menu | In-window header-bar menu button (`≡`) |
| **Primary modifier** | Command (`⌘`) | Control (`Ctrl`) | Control (`Ctrl`) |
| **Preferences / Settings** | `⌘,` (under App menu) | `Ctrl+,` | `Ctrl+,` |
| **Closing last window** | Keeps app running in Dock (`⌘Q` quits) | Usually quits the app (`Alt+F4` quits) | Usually quits the app (`Ctrl+Q` quits) |
| **Dialog primary button** | Right side (Cancel left, Primary right) | Left side (Primary left, Cancel right) | Left or OS-native header/dialog order |

- **Window lifecycle, geometry & dirty close:** Remember window size, maximized state, split-pane ratios, and monitor position across restarts—clamping safely onto an active display if a secondary monitor was disconnected. Prompt cleanly on closing dirty documents (*Save / Don't Save / Cancel*) using native OS dialog conventions.
- **Multi-window & tiling:** Support OS window snapping/tiling cleanly (`Snap Layouts` on Windows, native tiling/full-screen on macOS/Linux) and degrade gracefully at compact half-screen widths (`~640–720px`) without clipping toolbars or sidebars.
- **Workstation density & spatial hierarchy:** Use collapsible navigation sidebars, resizable split panes (with keyboard splitter support), persistent inspector panels, and contextual toolbars rather than forcing multi-page web redirects for desktop workflows.

---

## 2. Keyboard-First Craft, Shortcuts & System Integration

- **Standard shortcut compliance:** Always honor OS-native editing and window shortcuts (`Copy`, `Cut`, `Paste`, `Paste Plain Text`, `Undo`, `Redo`, `Select All`, `Find`, `New`, `Save`, `Close Window`, `Quit`, `Zoom In/Out/Reset`). Never override `⌘Tab`, `Alt+Tab`, `⌘Space`, or OS screenshot chords.
- **Discoverable acceleration:** Provide a keyboard-invocable **Command Palette** (`⌘K`/`Ctrl+K` or `⌘⇧P`/`Ctrl+Shift+P`) and a searchable **Keyboard Shortcuts** overlay (`⌘/` or `Ctrl+?`) displaying the active platform's actual modifier glyphs.
- **Full keyboard & screen-reader operability:** Every toolbar action, sidebar tree item, table row, context menu, and inspector field must be reachable via Tab/arrow navigation with unmistakable focus rings and expose native OS accessibility trees cleanly to **macOS VoiceOver**, **Windows Narrator/NVDA**, and **Linux Orca (AT-SPI)**—never require a mouse for core workflows.
- **Undo / Redo command stack:** Support multi-step `Undo` / `Redo` for document edits, canvas changes, and destructive list operations wherever practical, showing the action name (`Undo Delete Layer`).
- **Native file & OS integration:**
  - Use native OS **Open / Save** file dialogs (respecting last-used directory and OS bookmarks/sandbox grants) instead of custom web file trees.
  - Support OS **drag-and-drop** for files and text with clear drop-target highlights—always paired with a menu/button file-open alternative.
  - Preserve **clipboard fidelity** (plain text + rich/structured formats where appropriate) and never read clipboard contents silently without user action.
  - Use **OS notifications** and **menu-bar / system-tray icons** with strict restraint: notify only for user-requested background completions or urgent alerts, never promotional popups.

---

## 3. Performance, Display Scaling & Desktop Trust

- **Resource discipline:** Aim for fast cold launch, minimal idle CPU/battery wakeups (no busy-wait timers when minimized/unfocused), and bounded RAM usage—especially on Electron/Chromium wrappers.
- **Display & OS theme fidelity:** Support fractional and mixed **HiDPI / multi-monitor scaling** (`1x`, `1.25x`, `1.5x`, `2x` crisp vector icons and text), sync with OS **Dark / Light / High Contrast** themes automatically, and honor OS reduced-motion settings.
- **Local-first resilience & updates:** Work smoothly offline for local projects/files, save atomically (write temp file + rename so crashes never corrupt user data), and present **auto-updates transparently** (opt-in or restart-when-ready—never interrupt unsaved work with a forced restart).
- **Security & sandboxing:** Request least-privilege filesystem/OS permissions, sign and notarize distributed binaries, isolate untrusted web/plugin content (disable Node integration in renderer views on Electron; tighten IPC allowlists on Tauri), and store credentials in the OS keychain.
- **Desktop Evidence Pack (see [../core/verification-and-review.md](../core/verification-and-review.md)):** Capture standard and compact half-screen window sizes, dark + light + high-contrast themes, HiDPI rendering, and a keyboard-only navigation + shortcut walkthrough before cold review.
