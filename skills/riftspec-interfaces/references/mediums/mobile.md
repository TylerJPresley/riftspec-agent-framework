# Medium Adapter — Native Mobile (iOS & Android)

Load alongside `references/core/*` when building native (SwiftUI / UIKit / Jetpack Compose) or cross-platform (React Native / Flutter) mobile apps. Mobile web and PWAs use [web.md](web.md) instead.

---

## 1. Platform Idioms (iOS HIG vs. Android Material Design 3)

Respect each OS's navigation and muscle memory instead of forcing one platform's chrome onto the other:

| Pattern | iOS (Apple HIG) | Android (Material Design 3) |
|---|---|---|
| **Primary destinations (3–5)** | Bottom Tab Bar (persistent; never hide unpredictably) | Bottom Navigation Bar (compact) / Navigation Rail (tablet/foldable) |
| **Back navigation** | Leading `< Back` button + left-edge swipe-back gesture | System predictive back gesture + top-app-bar up arrow |
| **Secondary menus / actions** | Context menus, Action Sheets, or trailing `…` menu | Overflow menu, Modal Bottom Sheet, or FAB for primary creation |
| **Dialogs & drawers** | Centered Alert (brief, `<= 2–3` buttons) or detented Sheet (`medium`/`large`) | Material Dialog or Modal Bottom Sheet with drag handle |
| **Refresh** | Native pull-to-refresh control | SwipeRefresh / PullToRefreshContainer |

Keep **brand identity, terminology, and core task flows consistent** across iOS and Android while keeping **navigation mechanics, pickers, typography defaults, and back behavior native** to each OS.

---

## 2. Touch Ergonomics, Safe Areas & Virtual Keyboards

- **Thumb-reach zones:** Place high-frequency navigation and primary actions in the lower half / bottom bar where a one-handed thumb reaches naturally; place infrequent or destructive controls (Sign out, Delete account) away from accidental thumb zones.
- **Hit targets:** Enforce at least **`44×44pt`** on iOS and **`48×48dp`** on Android (including expanding hit slop around small visual icons) with `>= 8pt/dp` separation between adjacent controls.
- **Safe areas, edge-to-edge & adaptive sizes:** Respect OS safe-area insets (status bar, Dynamic Island/notch, home indicator, Android 15+ mandatory edge-to-edge system bars, rounded corners, foldable hinges). Adapt layouts cleanly across phone, tablet, and foldable **Window Size Classes** (*Compact / Medium / Expanded* — switching bottom bars to navigation rails/split views on wider screens), and never place interactive controls behind system gesture regions.
- **Virtual keyboards & semantic inputs:**
  - Select the right OS keyboard per field (`email`, `decimal`/`number`, `phone`, `url`, `search`) and configure return-key semantics (`Next`, `Done`, `Search`).
  - Wire OS autofill (`textContentType` on iOS / `autofillHints` on Android) for `username`, `password`, `oneTimeCode`, and address fields—never block paste.
  - Adjust scrollable layouts smoothly when the soft keyboard opens so the focused input and primary submit button remain visible above the keyboard, and provide a clear way to dismiss the keyboard.
- **Gestures & haptics:** Pair every swipe action (such as swipe-to-archive) with a visible single-tap menu alternative (WCAG 2.2 SC 2.5.7). Use system haptics sparingly for meaningful state changes (selection snap, confirmation, warning)—never buzz on routine scrolling or taps.

---

## 3. Accessibility, Scaling & Appearance

- **Dynamic Type / Font Scaling:** Support OS text scaling up to **`200%+`** (iOS Dynamic Type Accessibility sizes / Android Font Scale) by switching cramped horizontal rows to vertical stacks when text grows, avoiding fixed-height clipped labels, and keeping icons proportional.
- **Screen readers (VoiceOver & TalkBack):** Group compound list rows into logical focusable cells with concise labels, mark decorative imagery hidden from accessibility, expose custom actions for swipe behaviors, and post accessibility announcements for async status updates.
- **Appearance & motion:** Honor system Dark/Light mode automatically (plus optional in-app override), OS High Contrast / Increase Contrast, Bold Text, and Reduce Motion (replacing spring/slide transitions with subtle opacity crossfades).

---

## 4. Offline Resilience, Permissions & Mobile Delivery

- **Performance & battery:** Target fast cold start (`< 1.5s` to usable content), smooth `60/120fps` scrolling (zero main-thread I/O or image decoding), bounded image caching, and respectful background polling/cellular usage.
- **Offline-first, deep links & state restoration:** Cache last-known read views locally, surface a non-blocking offline banner when disconnected, persist unsaved drafts across app backgrounding/OS process kill, and handle **Universal Links / App Links** cleanly so deep links land on the exact target screen after cold launch or sign-in.
- **Just-in-time permissions:** Never ambush users with a stack of OS permission dialogs (`Camera`, `Location`, `Notifications`, `Contacts`) on first launch. Request each permission only at the exact moment the user invokes a feature requiring it, explain *why* in plain language first, and degrade gracefully with a direct link to OS Settings if denied.
- **Security & storage:** Store auth tokens and secrets strictly in OS secure storage (iOS Keychain / Android Keystore), never in plaintext preferences or logs; mask sensitive screens in the OS app-switcher snapshot when handling financial or health data.
- **Mobile Evidence Pack (see [../core/verification-and-review.md](../core/verification-and-review.md)):** Capture small-screen and large-screen screenshots in dark + light modes, a **`200%` text-scale** pass, a keyboard-open form state, and empty/offline/error states on real simulators or devices before cold review.
