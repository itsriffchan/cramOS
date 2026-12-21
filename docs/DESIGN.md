# CramOS design

Read alongside [requirements](REQUIREMENTS.md) and the [static mockup](../mockup/index.html). Direction: Windows 11 taskbar and calm study palette paired with [ProzillaOS](https://os.prozilla.dev/)-inspired desktop icon grid, a compact study window, two-pane Start drawer, and layered original SVG icons. No copied assets or trade dress replica is claimed.

## Visual concept

An airy periwinkle desktop, original folded-ribbon wallpaper, rounded pale windows, restrained blue accents and friendly folder icons. Use a warm peach accent for the second year and mint for the third; year labels always accompany colors. The large wallpaper is CSS gradients and simple shapes, not video, canvas animation or a downloaded image. All palette choices below are proposed defaults.

Opening screen: small CramOS wordmark above the centered prompt “Where are we studying today?”, with First Year, Second Year and Third Year as equal cards in one horizontal row. Each has an original abstract avatar and subtitle. Optional sign-in is secondary; the year cards themselves continue as guest. Year choices remain accessible to signed-in users and do not create separate accounts.

Desktop: use the full viewport with no top bar. Put the original CramOS wordmark and year subtly into the wallpaper; it is decorative, behind windows and never intercepts input. A multi-column desktop app grid (`106×106px` tiles) launches Reviewers, Assessments and Practice exams. Start also provides Continue studying and Study guide. No file browser opens automatically. All three shortcuts share one movable study window and one taskbar entry. Choose a subject and open a material inside that window. Review files remain a collection inside Reviewers. The window opens at up to 760 by 520 pixels and keeps its size and position when the view changes. Avoid decorative statistics, slogans or invented user history.

Keep the centered Windows-11-style taskbar at 48px, with at least 44px activation areas. Save status sits at its left and expands upward to recovery tools; errors, temporary use and quarantined records remain visible and automatically expanded. Window launchers are centered, and the theme toggle sits beside the clock at right. Start opens centered above the taskbar as a two-pane drawer with the Guest/local-progress profile and Switch year in its left utility rail, and study tools plus current-year subjects in the main pane. Accounts remain deferred; year choices are filters, not accounts. The chooser keeps its header. Use the shared taskbar height for window bottom bounds and Start: normal windows leave space around the workspace, maximized windows and Start leave 8px above the taskbar. The standalone mockup remains the original visual reference.

## Screens and hierarchy

```text
ENTRY
  CramOS                                           Local progress

                    Your study space, ready.
                  Choose your year to settle in.

            [ 01 / First ] [ 02 / Second ] [ 03 / Third ]
                 One workspace. A little more focus.

DESKTOP
  [Reviewers]   + Reviewers --------------------------------- [_][□][×]
  [Assessments]| Choose a subject                                      |
  [Practice]   |   Sample subject [example]                            |
  [Continue]   | Open subject → review materials                       |
  [Guide]      +------------------------------------------------------+
                | Continue    |   Real subject names are TBA            |
                +------------------------------------------------------+
                                                    CramOS / First Year
  [Save status]     [Start] [Reviewers] [active study]      [Theme] clock
                    Start footer: [Guest / Local progress] [Switch year]

STUDY
  [subject breadcrumb] [mode label] [Elapsed 00:04:12] [window controls]
  Title / question stem                 [question navigator]
  [accessible response controls]        [Flag for review]
  [Previous if allowed]                 [Next] [Submit]

RESULTS
  Session complete · points / percentage · elapsed · threshold
  [All] [Missed] [Flagged] → per-item answer and explanation
  [New attempt] [Back to subject]
```

The numeric navigator supports orientation; avoid a prominent “questions remaining” counter. Never show a time countdown. Setup uses plain wording for the authored assessment versus assembled practice exam distinction. Exam mode is a labeled checkbox with its irreversible navigation rule, not a hidden preference.

App hierarchy: Year desktop → Reviewers / Assessments / Practice app → subject → material. Each mode has its own visual identity, subject selection and material list inside the shared window. Review files may be organized as collections within Reviewers; the desktop itself contains apps. Existing subject and collection URLs remain valid for bookmarks. Mode lists support title/tag search, Clear search, and title/type/recent sorting. Do not invent actual subject titles.

## Window model

Each desktop app has an original mark shared by its launcher, Start entry and window. The Reviewers shelf scene starts below the window controls. A three-tier oak cabinet takes three quarters of the library room, with a tabletop OPAC computer beside it. In narrow windows, a compact computer sits below the cabinet. Tall covers on the illuminated middle shelf page in place. The upper and lower shelves contain dimmed decoration and the active book’s module and description previews. Escape dismisses both cards. Opening a book provides the full description and modules, including on touch. The computer opens a nearly square green terminal beside a decorative tower against the library backdrop and focuses the search field. The terminal shows the selected year and a table of matching course codes, subject titles and module counts. Activate a row to open its subject. The return link, result count and page controls sit below the table. Shelves and catalog each page within the window, and returning from a subject restores the originating page and focus, along with the catalog query. Subject materials and reader navigation share the library styling. Future term grouping is tracked in the [app roadmap](DESIGN.md#app-roadmap). Assessments uses ruled paper rows, and Practice uses a side panel and stacked cards. Continue studying groups resume and history in a journal. Study guide is a readable handbook describing the three modes.

- Opening a material, resuming a saved session and retaking an exam replace the content of the current window. Back returns to the originating list or session. Desktop shortcuts switch the shared window to their entry view.
- Single click or keyboard activation opens a shortcut. No double-click dependency. Restore existing instances instead of duplicating a running exam.
- Window chrome exposes Minimize, Maximize/Restore and Close in a 44px title bar, with accessible names and tooltips. There is no Move button, Position strip, or visible resize-corner marker; invisible edge and corner resize zones allow dragging any border or corner to resize non-maximized windows. Dragging the title bar moves the window. Keep controls in viewport and constrain windows above the taskbar. The explorer status line is a single 22px row with the item count on the left and vertically centered, or “Your workspace” outside the library.
- Title-bar dragging is the window gesture. Escape cancels a live drag. Reloading or switching years resets position and size. Maximized windows must be restored before dragging. Minimum size is 480×410px where space permits, shrinking the minimum to fit smaller available bounds. Windows stay above the taskbar with an 8px safety margin.
- Minimize removes the window content from focus order and exposes it in the taskbar. Maximize uses the available browser viewport, without requesting fullscreen permissions. Restore returns saved bounds. Only focused window gets stronger border/shadow; never use blur to make study text indistinct.
- Closing a study window saves and leaves the attempt resumable; it is not Submit or Abandon. Show a confirmation only if a save failed. Switching year preserves the active attempt; Continue identifies its original year. A second attempt requires Resume or Abandon.
- Focus window on activation; move focus to heading when opening, restore to launcher on close, and to taskbar on minimize. Modal confirmations alone trap focus. Minimized contents are inert.
- Remember explorer view/sort and snap/maximize choices per device; do not sync coordinates across devices. Manual bounds remain in memory for the current year workspace, survive minimize/close and maximize/restore, and reset on reload or year switch. Browser resizing reclamps relative bounds. Chooser appears each new visit with last year highlighted. The mockup need only demonstrate open/close/minimize/maximize; it is not the final window manager.

## Tokens and interaction

| Token | Proposed value/rule |
| --- | --- |
| Font | `"Segoe UI Variable", "Segoe UI", system-ui, sans-serif`; no remote font fetch |
| Body/reading | 16px / 1.6; reading column 65–75 characters; study heading 24px |
| Small metadata | 13–14px / 1.5; never reduce answer text below body size |
| Spacing | 4, 8, 12, 16, 24, 32, 48px scale |
| Text / muted | `#20283f` / `#526078` on light surfaces |
| Primary / primary text | `#3856b8` / `#ffffff` |
| Surface | `#fbfcff`; chrome `#f0f3fb`; selected `#e7edff` |
| Wallpaper | `#dde5fa`, lavender `#d9d4f5`, sky `#c5dff4`; decorative only |
| Border | `#d8deec` decorative; meaningful input boundaries `#75829b` |
| Success / error | `#196347` / `#a92e43`, always accompanied by icon/text |
| Focus | 3px `#3156b7` plus 3px light offset; must be visible on every surface |
| Radius | 8px controls, 12px windows, 20px entry cards |
| Shadow | One low-opacity static shadow per window; no animated shadow |
| Motion | 120–160ms opacity/transform only; no boot animation or perpetual motion |

Check actual foreground/background combinations during implementation: 4.5:1 for ordinary text, 3:1 for large text and meaningful controls. Decorative borders may be lighter only when they do not identify a control. Hover lightly tints, active presses by 1px, selected adds outline and text, disabled remains legible and explains why. Use at least 44×44px activation areas, including window buttons. `prefers-reduced-motion` removes nonessential transitions. Avoid `backdrop-filter` on large overlapping regions; an opaque surface should already look complete.

## Appearance modes

Optional dark mode is part of the current design. Preserve the existing light appearance as the default; offer a labeled **Dark mode** toggle in the year chooser header and an icon button with the same accessible name in the desktop taskbar. Its accessible name stays constant and `aria-pressed` communicates whether dark mode is enabled; its tooltip identifies the next appearance. Tab and Enter/Space operate it through native button behavior, without a global shortcut. Both toggle instances always reflect the same state.

Dark uses deep navy surfaces with lavender-blue accents, retaining the original shapes, spacing and year illustrations. Apply it to wallpaper, year cards, desktop shortcuts, explorer/sidebar, menus, window chrome, reviewer, all four question controls, results, dialogs and focus states. Use semantic theme tokens and scoped CSS; never invert the page with a filter. Keep native fields and browser-rendered selects consistent through `color-scheme`.

| Dark token | Value |
| --- | --- |
| Wallpaper base | `#121829`, with restrained violet/blue gradients |
| Reading/window surface | `#1a2235` |
| Raised control/chrome | `#202a40` |
| Text / muted text | `#e8ecf7` / `#b8c1d7` |
| Primary | `#adc1ff` with `#151d32` text |
| Decorative / meaningful control border | `#38435c` / `#929fba` |
| Focus | `#b3c7ff` |

Remember only `light` or `dark` in device preference key `cramos-theme`, separate from attempts and account sync. Restore a valid saved dark choice before the first paint where scripting permits; missing, invalid or inaccessible storage falls back to light. If saving fails, the theme still works for the current visit. This is the one persistent setting in the mockup; study progress remains unsaved. No automatic system-theme switching is required for this enhancement. Switching appearance must preserve focus, current answers, elapsed timing, window position and navigation state. Do not animate the entire palette.

Check readable text, input boundaries, selection, hover and focus in both themes, including after opening a new preview or dialog. Contrast targets remain the same; browser visual and keyboard checks are still required before claiming accessibility conformance.

## Icons, content and accessibility

The implemented reviewer uses a readable material column with section navigation, examples/summary surfaces, cited media and explicit saved read status. Section actions focus and scroll their heading while preserving the file URL. Optional self-check groups load on request and remain ungraded; revealing locks that response until Reset. Focus moves into feedback on reveal, back to the check heading on reset, and back to Open self-checks when hidden. No timer or aggregate score is shown in a reviewer. Read marks and reading position now persist on this browser; clearing a mark requires confirmation. Self-checks remain visit-only.

Fixed assessments now use the same native fields and theme tokens. Setup summarizes the fixed question count, threshold, elapsed-only timing, scoring and navigation, and explains browser-local saving. The runner shows one question, an elapsed timer without live announcements, textual answer/flag/lock status in its navigator, and Submit at any point. Exam mode disables other question buttons; Next confirms the permanent lock, including an explicit incomplete-answer warning. Dialogs initially focus Cancel, support Escape cancellation and restore the invoking control. New questions and results focus their headings. Results display one decimal percentage, points, threshold, timing and all/missed/flagged review with both answers, explanation and attribution. The save indicator in the chooser header or desktop taskbar expands to Retry, explicit temporary-use acknowledgement, export and damaged-record recovery. Continue studying provides saved-history links and a labeled recovery-file input. Pending/failed states never display Saved; a failed forward commit/submission leaves the prior question/result intact. Retakes retain older results. Browser rendering and native dialog focus trapping still require acceptance checks.

Folders mean navigable collections; paper with lines means reviewer; checklist means assessment; spark/grid means generated practice; bookmark/flag means review marker; play/clock means resumable attempt. Every icon has a text label or accessible name. Subject icons share the folder silhouette and differ only in accent/optional initials; never imply subject taxonomy through color alone.

Use native radio/checkbox/select controls and distinct blank labels. Explanations appear in a readable feedback panel after the permitted reveal event, never as hover-only tooltips. Error states include the failed action, current save status and Retry. Loading indicators use a status message and preserve layout; no fake progress bars. Results list both the learner response and correct response in words, plus source/explanation, with missed and flagged filters.

Study windows use semantic headings, fieldsets and landmarks. Use `role="status"` for meaningful save/load messages; elapsed clock is not a live region. Announce new question headings on navigation. Buttons are not divs with click handlers. Full keyboard table and forward-only exceptions: [REQUIREMENTS.md](REQUIREMENTS.md#keyboard-and-assistive-technology).

Practice setup now presents native grouped topic/difficulty/type/tag checkboxes, a labeled integer count, live eligible count, and explicit smaller-count choice. The initial suggestion may adapt to the pool; later filtering never changes the requested count automatically. Zero matches and below-minimum pools explain how to clear/change filters. Authored restrictions remain after clearing learner choices. Loading failures offer Retry; closed setup requests are aborted. The same exam-mode notice, native controls, dialogs, save indicator, elapsed display and result review serve both graded modes. Retakes preserve prior results and reuse saved filter/count presets with a new seed; unknown presets require clearing. No sample question/key preview or progress count appears during setup.

Current local-only delivery uses a Local progress button in the chooser and a Guest profile button named About local progress in the Start footer. Its dialog explains browser-local saves, the save indicator and manual export/import. Closing it restores focus to the persistent Start launcher. Accounts and cloud sync are explicitly deferred; no sign-in form or cloud-ready badge is shown. Switching years from Start returns to the chooser without resetting the active attempt or theme.

## Responsive scope

Desktop layouts at approximately 1024px and wider are the present design target, to be verified at 1280×800 and 1440×900 when a browser is available. Support zoom, scrolling and accessible controls now; never block essential controls behind an unmovable window. The current desktop uses relative left/center/right layouts and maximize/restore rather than stored freeform pixel positions. The mockup and app preserve desktop composition on narrow screens with scrolling rather than claiming mobile support. Actual visual/zoom acceptance is still pending; DOM tests do not establish it.

**Future:** on phones, turn year cards into a vertical chooser, replace floating windows with one full-width route, use a compact bottom navigation, collapse folder sidebar, and move navigator into a sheet. On tablets, default to maximized single window with optional split view. Preserve hierarchy and engine state; users never need to drag a window. Do not make a polished mobile layout a present milestone requirement.

## Reusable component inventory

| Group | Components |
| --- | --- |
| Entry/shell | Brand, YearChooser, YearCard, ThemeToggle, DesktopShortcut, Taskbar, StartLauncher, GuestAccountButton |
| Windows | WindowFrame, WindowControls, SnapActions, ModalConfirm, SaveStatus |
| Library | Explorer, Sidebar, Breadcrumbs, SearchField, SortSelect, FolderTile, ContentRow, EmptyState |
| Study | ReviewerReader, SectionNavigation, StudySetup, ElapsedTimer, QuestionRenderer, ChoiceGroup, BlankInputs, DropdownInputs, FlagToggle, QuestionNavigator |
| Results/recovery | ScoreSummary, ResultItem, ReviewFilters, SyncStatus, ConflictDialog, RecoveryPanel |

## Assets and mockup scope

Create original inline SVG icons and CSS wallpaper. Do not extract Windows, Netflix or ProzillaOS graphics/fonts/sounds. Any later asset library needs a license check and attribution record in the media manifest; do not assume a reference site's assets are reusable. Educational images require descriptions and source/license metadata per [DATA_FORMAT.md](DATA_FORMAT.md).

The self-contained HTML mockup has no external requests or dependencies. It demonstrates the year chooser, desktop, explorer, sample reviewer, question-type previews and result layout. Its sample controls do not score, authenticate, save progress or generate quizzes. The mockup labels this limit visibly, includes no real subjects, and must not be mistaken for the production application.

## App roadmap

The desktop now has three destinations. Start keeps the study guide and Continue studying, including history and recovery imports. Keep their existing URLs. The following visual changes are proposals. Build and review one at a time.

Use the library as a reference for scale and materials. Give each app one recognizable object that does useful work. Keep the navy or periwinkle desktop visible around the window. Reserve detailed artwork for choosing materials. Once a learner starts answering, give the space to the question.

### 1. Assessments — the exam desk

Start with the default 760 × 520 window. A shallow oak desk holds three overlapping manila subject folders with exposed tabs, course codes and paper counts. Use the existing rust accent. Each folder is a single link. Page additional subjects with labeled buttons. Focus or hover shows the first few paper titles. Enter opens the folder.

Inside, show a ruled paper list with search and sort. Selecting a paper opens a cream cover sheet showing its actual question count, passing threshold and navigation rules. Keep the exam-mode checkbox beside the warning that Next locks the answer. Give Start assessment one prominent position. On submission use a small ink-style score mark alongside the text result and a link to the first missed question when available.

Build the folder view in ModeApp first, using manifest data only. Reuse ModeMaterials and the current assessment setup. Verify empty subjects, long names, Back to the same folder, both navigation modes and saved locks after reload before adding artwork to results.

### 2. Practice exams — the index card box

Use a violet card box with subject dividers. Inside each subject, the front of each card names an authored practice set and describes its scope. Choosing a card opens the existing builder. Keep the filters on the left and a paper slip on the right showing eligible questions, requested count and Start practice exam. Stack them in narrow windows. Use native checkboxes and a number field.

For example, if 8 questions match a request for 12, keep 12 in the field and explain how to widen the filters or choose 8 explicitly. Show a count only after all referenced banks validate. Keep question text hidden until Start. Verify invalid banks, zero matches, retained filters, retakes and forward-only navigation with the shared engine.

### 3. Shared runner, results and Start

Keep one runner with the same flag, elapsed time, navigation and submission controls. Carry only the paper or card accent into the header. Keep answers and explanations behind submission. Let the results sheet switch between all questions and mistakes using the frozen result. Verify perfect scores, unanswered items and original results after retaking.

In Start, give an active attempt the first row with its title and Resume. Keep history and import available even with no active attempt. Use the existing guide for short help about locks and local saves. Avoid separate desktop apps for results, timers, settings or recovery.

### Review before moving on

For each change, check the restored and maximized window at 1280 × 800 and 1440 × 900 in both themes. Walk the flow with keyboard alone, test focus return, reduced motion and 200% zoom. Keep all actions usable without dragging or hovering. Run the aggregate and release checks and record evidence in [Release checks](RELEASE_CHECKS.md).

Reviewer term grouping waits for term labels, year assignments and an active-term rule. Keep all eligible subjects visible meanwhile. Later, preserve same-year bookmarks, include unassigned subjects on shelves and test multi-term and off-term catalog results. Update the contract, schemas, types, examples and validation together. Accounts and sync remain deferred.

### Library artwork credits

The [oak texture](../src/assets/reviewer-oak.webp), [room](../src/assets/reviewer-library-room.webp) and [desk](../src/assets/reviewer-catalog-table.webp) were generated with ImageGen. The [computer](../src/assets/reviewer-reference-computer.webp) was cut out from the user’s reference using ImageGen. Both OPAC views use that image. The [Interaction Library](https://library.jjangik.kr/) informed the cover interaction.
