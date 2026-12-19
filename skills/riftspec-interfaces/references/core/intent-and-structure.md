# Core 1 — Intent, Structure & Information Architecture

Grounded in Garrett's 5 Planes (*Strategy → Scope → Structure → Skeleton → Surface*), ISO 9241-110 (*Suitability for the task*), and Nielsen's Heuristics (*Recognition rather than recall*, *Aesthetic and minimalist design*). Applies across Web, Mobile, Desktop, and CLI.

---

## 1. Pick the User Mode First

Match layout ambition and density to what the human came to do:

- **Persuade** *(landing pages, destination guides, onboarding, product intros)*: The user decides and acts. Command Viewport 1 with a bold, eye-catching focal stage (full-bleed scenic or editorial artwork/photography under a directional contrast scrim, a live interactive demonstration, or dramatic display typography paired with a real visual anchor), a tight plain-English hook, and one unmistakable primary action—never ship a flat `<h1> + <p> + 2 buttons` text dump on a bare canvas. Point navbar and above-the-fold CTAs directly to the page's real conversion destination (repo, signup, booking, checkout) with visible labels rather than unlabeled icons, search filters, or internal detours; keep paired CTA buttons on one row across `1024px–1440px` desktop widths and check combined vertical seam padding across contrasted hero-to-section boundaries so adjacent bands never create oversized empty voids. Keep internal jargon, flag matrices, and dense edge-case tables off the opening screen.
- **Read** *(documentation, specs, guides, `--help` reference)*: The user seeks fast, accurate comprehension. Lead with stable heading hierarchy, scannable progression, real artifacts/examples, and predictable local navigation.
- **Operate** *(apps, dashboards, workstation tools, interactive CLIs)*: The user completes recurring work. Open directly on the workspace or live status with predictable density, keyboard/accelerator efficiency, and honest loading/empty/error states—never bury core actions behind promotional banners or nested menus.

---

## 2. Task-First Journey Mapping

Before sketching screens or commands, answer four plain questions:
1. **Who is using this right now, and what concrete problem do they recognize?**
2. **What is the single primary action or answer needed first?**
3. **How do we *Show* instead of *Tell*?** Show a real artifact, live state, before/after delta, or working example rather than a wall of explanatory prose.
4. **What question does each progression step answer?**
   - *First screen / Viewport 1:* What is this, why does it matter, and how do I start?
   - *Orientation:* Do you understand my exact workflow or failure mode?
   - *Mental model:* How do the pieces fit together in 3–5 clear steps?
   - *Self-selection:* Which path, lane, or command fits my situation?
   - *Proof & action:* Does it hold up for real, and what is the lowest-friction first step?

---

## 3. Information Architecture & Cognitive Load

- **3-second squint test:** Blur your eyes on any screen—can you immediately spot the #1 focal point, #2 support, and reading/action order? When every element shares the same size, weight, and border, hierarchy has failed.
- **Section boundaries beyond font size:** Establish clear transitions between major sections using deliberate structural anchors (a semantic kicker/marker, a full-width divider, or an alternating surface band) rather than relying on heading font size alone.
- **Proximity before containers:** Group related controls tightly and separate distinct groups with whitespace before adding borders, boxes, or nested panels. Never nest cards inside cards.
- **Give every fact one home:** Never repeat a heading verbatim in the sentence below it or duplicate the same settings panel across multiple routes.
- **Recognition over recall:** Keep current scope, active filters, selected items, and primary options visible in context rather than forcing the user to remember state from a prior screen or command.
- **First-run onboarding restraint:** Prefer contextual empty states, inline hints, and dismissible getting-started checklists over unskippable multi-step modal coachmark tours that block users from the workspace.
- **Match layout to the cognitive job:**
  - *Before vs. After* → direct side-by-side contrast or instant toggle showing one clear delta.
  - *System flow* → compact 3–5 node schematic diagram with concise labels.
  - *Sequence / workflow* → numbered progression or stepper.
  - *Choosing between paths* → guided 1–2 click selector or crisp comparison table.
  - *Philosophy / limits / narrative* → open editorial typography without heavy card frames.
  - *Reference lookup* → scannable aligned table with stable sort/filter keys.

---

## 4. Navigation Models Matched to Depth

- **Always show where you are:** Mark the active route, tab, pane, or context with both semantic state and a visible non-color indicator (weight, underline, bar, or fill).
- **Keep top-level navigation tight:** Limit primary navigation to **4–7 top-level destinations** (3–5 on mobile bottom bars). Group secondary or rare utilities cleanly rather than crowding the primary bar.
- **Scale navigation to hierarchy depth:**
  - *Shallow (`1–2` levels):* Persistent top bar, bottom tab bar, or clean flat subcommand set.
  - *Deep (`>= 3` levels):* Add breadcrumbs or a clear back-stack path showing the current location and parent chain.
  - *Long `Read` surfaces:* Pair persistent section navigation with an in-page outline highlighting the active section.
  - *High-frequency `Operate` surfaces:* Pair persistent navigation with quick search or a command palette (`Cmd+K` / `Ctrl+K` / fuzzy jump) so experienced users bypass menu traversal.
- **Honest entry & exit paths:** Every sub-flow, modal, drawer, or subcommand must provide a clear escape hatch (back, cancel, close, or `q`/`Esc`) that returns the user safely without losing unrelated context.
