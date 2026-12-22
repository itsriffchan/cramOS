# CramOS local release checks

Step 8 engineering work, recorded 2026-12-11. Current delivery remains **local-only with sample content**, as requested. This report does not approve public release. Accounts/sync stay deferred; phone/tablet layout stays future scope.

Desktop app revision, 2026-12-16: `npm run check` passed 121 tests and `npm run check:release` passed with 48,750 bytes initial JavaScript gzip, 45,761 bytes deferred JavaScript gzip, and 7,658 bytes initial CSS gzip. This verifies emitted assets and budgets, not native-browser appearance or accessibility.

## Single study window

The December 18 revision uses one window and taskbar entry for all desktop shortcuts. DOM checks cover frame identity, maximize state, in-window Back, stable browser history and resuming a locked exam from another year. The production artifact gate passed with 48,486 bytes initial JavaScript gzip, 45,769 bytes deferred JavaScript gzip and 8,420 bytes initial CSS gzip. Native visual and accessibility checks remain pending because the interactive browser connection was unavailable.

## Reviewer bookshelf

The ten desktop DOM tests passed, including opening a subject spine with Enter and returning from a reviewer in the same window. The release gate measured 48,569 bytes of initial JavaScript and 8,894 bytes of initial CSS after gzip. Native inspection of shelf layout, hover and reduced motion remains pending because the preview browser connection was unavailable.

Library redesign, 20 December 2026: DOM coverage includes preview via hover and focus, Escape dismissal, catalog search and empty results, focus and query restoration, guarded bookmarks, and manifest-only browsing. The production artifact gate passed with 50,285 bytes of initial JavaScript, 45,735 bytes of deferred JavaScript and 9,723 bytes of initial CSS after gzip, with 25 verified content documents. Static solid-color spot checks for new library paper, preview, sign and spine text ranged from 6.23:1 to 11.50:1. The browser access host was unavailable, so rendered layout, zoom, touch behavior, contrast and assistive technology remain pending. Off-term catalog filtering awaits curriculum metadata.

Oak cabinet and dual previews follow-up: the release gate verified the emitted 58,898-byte oak WebP referenced by the stylesheet. The build measured 50,712 bytes of initial JavaScript, 45,809 bytes of deferred JavaScript and 10,739 bytes of initial CSS after gzip. DOM checks exercise the above-shelf module card, below-shelf description card, course-code search and manifest-only hover. The browser host remained unavailable for a visual inspection of the new cabinet.

Full-window cabinet follow-up: `npm run check` passed 127 tests, including the three-tier structure, decorative shelves outside the tab order, and the unchanged hover, keyboard and catalog flows. `npm run check:release` passed with 50,784 bytes of initial JavaScript, 45,811 bytes of deferred JavaScript, and 11,342 bytes of initial CSS after gzip. The dev server served the revised styles. Native inspection of the full-window layout and lighting remains pending because the browser host was unavailable.

Cabinet and computer follow-up: all 127 tests passed. The Reviewer DOM checks cover preview coordinates for different covers, keyboard focus, dismissal, the computer link, the browser-style book search, and focus restoration from the catalog. The release gate passed at 51,090 bytes of initial JavaScript, 45,810 bytes of deferred JavaScript, and 12,751 bytes of initial CSS after gzip. The browser host was unavailable, so the three-to-one layout and preview placement still need rendered inspection.

Book table and paged shelf, 21 December 2026: `npm run check` passed all 128 tests. Coverage includes table → pile → search, stable nonmatching spines, page changes for search matches, and page and focus restoration. The release gate passed at 51,684 bytes of initial JavaScript, 45,814 bytes of deferred JavaScript, and 12,920 bytes of initial CSS after gzip. The dev server served the revised Reviewer module and styles. The browser host was unavailable, so single-page fit, zoom and native focus still need rendered inspection.

Tabletop computer follow-up, 21 December 2026: all 128 tests passed, including direct activation of search from the computer, focus restoration, in-place spine highlighting and paging. The release gate passed at 51,589 bytes of initial JavaScript, 45,812 bytes of deferred JavaScript, and 13,094 bytes of initial CSS after gzip. The browser host remained unavailable for rendered inspection.

Library room follow-up, 21 December 2026: the shelf view has no secondary year strip. The DOM suite verifies the decorative desk link still opens direct spine search. All 128 tests passed on rerun after a Start-menu readiness timeout. The release gate verified the room WebP (59,468 bytes) and transparent desk WebP (45,086 bytes), with 51,542 bytes of initial JavaScript, 45,814 bytes of deferred JavaScript, and 12,674 bytes of initial CSS after gzip. Both new images were served successfully by the dev server. The rendered room still awaits browser access.

Library image loading fix: the running dev server left two stylesheet URLs relative to the document. The resulting requests reached the HTML fallback. The room and desk now use explicit module-relative image URLs. Both URLs in the live module resolved to WebP responses. All 128 tests and the production release gate passed, including verification of the emitted room and desk assets. Native visual inspection remains pending.

Closer tabletop framing: the desktop catalog illustration has a tighter crop around the CRT and desk, with the full illustration retained for the compact station. The five Reviewer library tests and production release gate passed. The dev server served the updated stylesheet. Rendered framing still awaits browser access.

The Reviewer library again uses the beige CRT with a green OPAC display, set on the wooden desk against the library backdrop. The five Reviewer library tests, planning checker, and production release gate passed. The browser access host was unavailable for visual inspection.

The OPAC opens a green catalog terminal with a labeled search field above the spines. The result count, paging and return link sit below them. All 128 tests and the production release gate passed, with 51,756 bytes of initial JavaScript, 45,817 bytes of deferred JavaScript and 13,636 bytes of initial CSS after gzip. Static token checks put terminal text at 5.75:1 or higher and the checked control border at 3.42:1 against its hover background. Browser access was unavailable for rendered verification.

The OPAC now shows a paged subject table with course codes and module counts. The 128 tests cover live filtering, empty results, keyboard activation, and restoration of the query, page and focus. The production release gate passed with 51,755 bytes of initial JavaScript, 45,816 bytes of deferred JavaScript and 13,469 bytes of initial CSS after gzip. Static table-text checks ranged from 5.38:1 to 7.85:1 for the tested headings and hovered row, and the focus outline measured 8.33:1 against the hovered row. Browser access was unavailable for rendered verification.

The larger tabletop computer opens a centered CRT terminal with the library backdrop visible around it. The five Reviewer library tests and production release gate passed, with 51,769 bytes of initial JavaScript and 13,746 bytes of initial CSS after gzip. The browser access host was unavailable for inspection of the new proportions.

The tabletop computer returns to its original size with larger OPAC lettering. The open catalog places the CRT and a decorative tower on a shared wooden surface. The five Reviewer library tests and production release gate passed, with 51,826 bytes of initial JavaScript and 14,164 bytes of initial CSS after gzip. Browser access was unavailable for visual inspection.

Both OPAC views use the same tower illustration and casing colors. The Reviewer library tests verify the shared markup and passed alongside the production release gate. Rendered appearance remains pending browser access.

The open OPAC sizes its tower to 90 percent of the CRT frame height. The production release gate passed after the sizing change. Browser access was unavailable for visual inspection.

On `test/opac-keyboard`, the catalog mirrors held search keys on a decorative keyboard, and the shelf computer and open tower use the same user-supplied reference cutout. All 129 tests and the production release gate passed. The release includes the 62,950-byte WebP, with 52,595 bytes of initial JavaScript and 13,988 bytes of initial CSS after gzip. Browser access was unavailable for visual inspection.

The test branch now gives the keyboard more width and height and adds a function row, navigation cluster and number pad. All six Reviewer library tests and the production release gate passed. Port 5174 served the updated stylesheet. Browser access was unavailable for visual inspection.

The test branch removes the on-screen keyboard and reclaims its space for the catalog. The reference computer cutout still serves from port 5174. The five Reviewer library tests and the production release gate passed.

## Repeatable commands

The sample catalog offers six reviewers, seven fixed assessments and six generated practice exams across three subjects in every year. The release gate verified all 25 catalog documents. A local-preview check loaded every reviewer self-check, resolved each fixed paper's question list and drew the default number of distinct questions for every practice exam.

The December 17 app appearance revision passed the release artifact gate at 49,669 bytes initial JavaScript gzip and 8,447 bytes initial CSS gzip. Browser visual acceptance remains pending.

```sh
npm ci
npm run check
npm run check:release
npm run measure:selection
npm audit
npm audit --omit=dev
npm run preview
```

Use `npm.cmd` on Windows if PowerShell blocks `npm.ps1`. Run the benchmark without the test suite/build running concurrently. Audit commands require registry access. CI runs install, aggregate checks and `check:release`; it does not deploy. A local pass is not evidence of a GitHub Actions run.

`check:release` builds first, then checks the Vite asset graph, transitive static and dynamic dependencies, relative HTML asset URLs, missing assets, gzip budgets, shipped manifest schema/relationships, current resource metadata, content-addressed document hashes and exact agreement with validated authored documents/media. Invalid content fails the build before Vite runs. Previous hashed content files remain available by the existing publication policy; this check does not promise removal of historical bundles or inspect a remote deployment.

## Bundle budgets

The gate sums gzip bytes per distinct file using Node's default gzip settings. Startup includes the static entry plus the JSON parser, catalogue validator and conditional private-record validator used during progress restoration, along with their static dependencies. This is more conservative than reporting only the entry filename. The remaining deferred budget includes every other view/validator, including reviewers and recovery, so it bounds the additional study code too. Shared files count once. Core engine/store code already in the shell counts toward startup; the views and content validators remain split.

| Measure | Recorded result | Budget |
| --- | --- | --- |
| Startup JS upper bound | 44.48 KiB gzip | 80 KiB |
| All remaining deferred JS | 44.69 KiB gzip | 50 KiB |
| Initial CSS | 6.31 KiB gzip | 35 KiB |
| Catalogue | 25 sample documents, one original SVG | Sources remain samples |

Final command output is authoritative if subsequent edits change these values. Bundle sizes do not establish rendering or interaction performance.

## Large-bank diagnostic

Reproduction uses the actual strict JSON parser, standalone bank validator, semantic/Markdown validation and practice sampling, with a fresh client and an in-memory response each iteration. The synthetic bank repeats the original fixture's four question types under unique IDs: 1,000 questions, 472,905 JSON bytes, selecting 50. Ten warmups precede 30 samples. It does not represent real curriculum complexity or network time.

Measured on Windows `10.0.26300`, x64, AMD Ryzen 5 7430U, 12 logical CPUs, approximately 15 GiB reported RAM, Node 24.14.1. Native-browser versions, rendering and throttling are not part of this diagnostic.

| Node-only elapsed measure | Median | p95 | Maximum |
| --- | --- | --- | --- |
| Strict load and semantic validation, including yields | 54.97 ms | 75.47 ms | 83.92 ms |
| Seeded selection | 1.44 ms | 2.32 ms | 2.39 ms |
| Combined | 56.48 ms | 77.79 ms | 85.20 ms |

Bank semantic validation now yields through a short-lived MessageChannel every 50 candidates and checks cancellation before continuing. It still validates excluded questions; chunking never permits a partially validated bank to start a session. Channels close after each yield. Regression coverage verifies cancellation and invalid questions near the end of a large bank.

The Node event-loop delay diagnostic recorded p95 31.11 ms and maximum 69.14 ms. This is not a browser task trace, and the maximum exceeds the 50 ms task target. **Large-bank responsiveness is not accepted yet.** Profile strict parsing/schema validation, semantic batches and GC in the target browsers; reduce work or move parsing/validation to a worker if measured tasks exceed 50 ms. Total yielded loading time is distinct from the longest uninterrupted task. Do not claim this change meets the browser performance budget.

## Accessibility work and limits

Code inspection corrected question navigator and progress-tool activation heights to at least 44px, choice answer text to 16px, primary-button hover colors to retain their contrasting foreground/background pair, and dark muted/control tokens. The progress disclosure no longer adds an unnecessary outer top margin in the header.

An sRGB/WCAG token calculation covers text, muted text, links, focus and meaningful control borders against window/chrome/panel/card/hover/selected/callout surfaces in both themes, plus primary text on the accent. All 36 pairs per theme meet the assigned 4.5:1 text or 3:1 focus/control threshold; the lowest meaningful-control pair is 3.16:1 in light and 3.14:1 in dark. Recheck after changing tokens. This calculation excludes composited wallpaper/translucent surfaces, disabled opacity, native controls and actual rendering; it is not a contrast or accessibility conformance audit.

Native-browser acceptance is blocked in this environment: the browser access host is unavailable, and Computer Use stopped because URL policy enforcement is unsupported for the available Windows browser. No alternate UI automation was used to bypass that stop. DOM tests do not verify native modal focus trapping, screen-reader announcements, layout or zoom.

## Remaining acceptance before release

| Area | Required evidence / action | Status |
| --- | --- | --- |
| Engineering | Aggregate checks, production artifact gate and HTTP byte checks at `/cramos/` | Passed locally; details below |
| Desktop coverage | Current Chromium and Firefox; record versions, OS/device, 1280×800 and 1440×900, both themes | Pending browser access |
| Keyboard and assistive technology | Year → folder → reviewer/self-check → assessment/practice → results; four native field types, visible focus, window restore/minimize, Escape/cancel, modal trapping, save/error announcements; screen reader and 200% zoom | Pending browser access |
| Saving in real browser | Free and forward-only answers/flags across reload/Back/year switch; submitted history and retakes; private/blocked storage, recovery export/import and failed-save retry | Automated DOM/IndexedDB coverage; native checks pending |
| Visual contrast | Primary hover, selected/focused/disabled controls, native selects, dialogs and translucent chooser surfaces in both themes | Token checks only; rendered checks pending |
| Device performance | LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 with recorded CPU/network throttling; 1,000-question task trace | Pending; Node diagnostic is not acceptance |
| Memory/history | Ten reviewer/study open-close cycles with post-GC heap snapshots; large saved-attempt history and listener/timer retention | Pending; owner history currently hydrates in memory |
| Dependencies | Review/remediate development advisory chain and rerun full audit | Five moderate development findings; zero production findings on this date |
| Public content/release | Approved subjects/materials and independent answer/source review; project/content licensing; hosting/domain and explicit deployment instruction | Samples retained by choice; public release undecided |

The five moderate audit findings follow `@preact/preset-vite → vite-prerender-plugin → node-html-parser → css-select → css-what`. npm offered a preset downgrade rather than a compatible direct update. No forced downgrade or cross-major override was applied. Upstream advisories identify css-what 8.1.0 as patched: [selector serialization](https://github.com/advisories/GHSA-4x64-245j-54h4), [deep parser nesting](https://github.com/advisories/GHSA-2xp8-p559-r942), [nested serialization](https://github.com/advisories/GHSA-9j36-46c5-8qff). These are development-chain findings, separate from the zero-finding `--omit=dev` result; that result is not a security guarantee.

## Final local verification

- `npm run check`: strict TypeScript, five authored documents, planning checks and **111 passing tests**. An earlier run hit the reader's 1-second cold-load readiness timeout while a competing benchmark ran; the isolated reader passed. Its readiness allowance is now 3 seconds, and the full rerun passed. This timeout is not a performance assertion.
- After strengthening the semantic-yield cancellation test to exclude parser/network awaits, all 11 practice-engine/release-gate tests passed again. The final build also typechecked that change.
- `npm run check:release`: production build and artifact gate passed; 15 JavaScript chunks, five current documents and one image. Exact gzip counts: startup 45,551 bytes; remaining deferred JS 45,761 bytes; initial CSS 6,460 bytes.
- Final production HTTP smoke check: 24 app/JS/CSS/catalogue/document/media files matched built bytes at `/cramos/`; JavaScript MIME types were correct, and the server root redirected to the app base. The temporary preview server was stopped afterwards. HTTP checks do not run application interactions.
- `npm audit --omit=dev`: zero findings. Full audit: five moderate development-chain findings as documented above. No dependency versions or lockfile changed.
- Static token contrast: 36 pairs per theme passed the thresholds described above. Native-browser acceptance and real-device performance/memory were not run.

No commit, push, service provisioning or deployment was performed. Keep a future commit focused on this coherent release-hardening change, with its checks and documentation together.

## Taskbar-only desktop follow-up

The desktop top bar is removed. The study stage now fills the viewport, with a decorative CramOS/year wordmark replacing the wallpaper slogan. The taskbar remains 48px with 44px activation targets: save/recovery at left, window launchers in the center, and theme beside the clock at right. Recovery tools open upward and automatically expand on failures, temporary use or quarantined records. Normal windows leave 20px above the taskbar, and maximized windows/Start leave 8px. The chooser retains its header; the original mockup is unchanged.

Start contains subject/guide/Continue links and a footer with the Guest/local-progress profile and Switch year. The profile opens existing local-progress information and returns focus to Start when dismissed. Account switching belongs here if accounts are implemented later; no provider or account support was added. Shared Taskbar chrome also supplies theme and year recovery before private progress initialization succeeds, while the save disclosure remains mounted outside it.

Verified locally: `npm run check` (strict TypeScript, content/planning checks and **112 passing tests**) and `npm run check:release` (production build, asset/content integrity and gzip budgets). Tests exercise taskbar appearance without closing the reviewer, Start profile focus restoration, usable theme/year recovery after storage opening fails, and actual Start → year chooser → another year → resume navigation preserving locked exam answers. No dependencies changed. Latest gzip counts: startup JS 45,704 bytes; remaining deferred JS 45,764 bytes; initial CSS 6,648 bytes. Rendered layout, native focus/contrast and performance acceptance remain pending because browser integration is unavailable. Keep this desktop-chrome feature, its tests and related documentation in one focused commit.

## Movable apps

All three app windows support title-bar dragging. There is no Move button, Position strip, or resize-corner marker. Escape, pointer cancellation/lost capture, viewport changes and unmount discard incomplete gestures and clear scheduled frames/capture. Reloading or switching years resets manual geometry; maximized windows must be restored before dragging. The explorer status line is one 22px row with the item count on the left and vertically centered. Normal and resized windows stay inside the stage above the taskbar, with minimum dimensions reduced only when the available stage cannot fit them. Manual relative geometry survives minimize/close and maximize/restore in the current year workspace, and resets on reload/year switch. Persisted preferences still ignore arbitrary coordinates.

Pointer samples are held in refs, with at most one pending animation frame. Movement previews use a transform. Pointer release commits one layout action. No study-store or per-move storage operation was added. Pure geometry/reducer tests cover bounds, smaller viewports and invalid actions. DOM tests simulate pointer capture, coalescing without child rerenders, cancellation, maximize/restore, reopening, control-click exclusion and cleanup. The assessment flow drags the study title bar and checks the selected answer remains before completing the existing exact-score test. These simulations do not establish native hit targets, pointer capture behavior, screen-reader feedback, paint cost or actual frame rates.

Verified: `npm run check` passed all **119 tests** plus typecheck/content/planning validation. After the final pointer propagation adjustment for outside-menu dismissal, all seven geometry/frame tests passed again. `npm run check:release` passed with startup JS 47,480 bytes gzip, deferred JS 45,762 bytes and initial CSS 6,854 bytes, across 15 JS chunks. Startup growth from the preceding taskbar-only build is 1,776 gzip bytes (about 1.7 KiB); no dependencies changed. This is bundle evidence, not a lag-free guarantee.

The reference site [responds with a JavaScript shell](https://os.prozilla.dev/), and its [official features](https://os.prozilla.dev/docs/about/features) confirm draggable/resizable windows. Interactive inspection was attempted again, but the browser access host was unavailable. No live interaction or performance measurement of ProzillaOS or this feature is claimed. Browser acceptance remains open. Keep the movable/resizable-window implementation, its tests and related docs in one focused commit.

## Desktop and Start checks, 22 December 2026

The desktop now lists Reviewers, Assessments and Practice exams. In the in-app browser at 1280 × 800, Start showed all five entries without clipping. Tab reached Continue studying and Enter focused its window heading. The aggregate check passed 129 tests including the Start guide and cross-year resume flows. The release gate passed with 51,778 bytes of initial JS, 45,809 bytes of deferred JS and 13,676 bytes of initial CSS after gzip.

Earlier in-app spot checks covered the library, both themes, self-check reset, window controls, assessment resume, practice and submitted history. The shortened OPAC hint fit at 1280 × 800 and 1440 × 900. Full browser and accessibility coverage remains open, including Firefox, 200% zoom, screen reader, reduced motion, long previews, touch and reviewer position on return. The Step 8 checklist above still applies.

Assessment desk implementation is recorded in [Assessment plan](ASSESSMENTS_PLAN.md). All 129 aggregate tests passed. Native-browser spot checks covered the three-subject sample desk, paper list and cover setup. The broader acceptance checklist remains open.

Assessment demo fidelity verification passed the 129-test aggregate suite, followed by all 12 desktop tests including the new eight-subject/count/year-isolation check. Final release sizes are 52,231 bytes initial JS, 45,820 bytes deferred JS and 15,386 bytes CSS gzip. In-app browser checks at 1280 × 800 completed a real fixed assessment with a 2/2 score, inspected its stamped result in light and dark appearances, and checked folder proportions at 1440 × 900. The final dark stamp border was brightened after inspection. Screen-reader, zoom and remaining release acceptance stay open.

Dark assessment follow-up inspected folders, subject list, setup, actual question submission/cancel and stamped results in the in-app browser. Fixed a near-invisible dialog heading caused by light-paper tokens inherited onto the dark modal. The modal now uses explicit dark paper tokens. Unified the search field surface and added dark ruled-paper backing/edges to the subject list. Browser reinspection confirmed readable heading and search field. The production release gate passed. This is visual spot-check evidence, not a complete contrast or accessibility audit.

Dark paper visual revision uses neutral charcoal, faint ruling, muted cream text and gray sheet edges. In-app browser inspection covered the paper list and original stamped result. The production release gate passed with 15,823 bytes initial CSS gzip. Shared setup/question surfaces inherit the same palette.

Appearance preference updated to cream stationery in both themes, with dark ink and a dimmed oak desk in dark mode. Paper fields, notices, score stamps and confirmation surfaces follow the cream palette. Browser inspection confirmed paper list and stamped result. Paper links use dark blue for cream-surface contrast.

Final assessment appearance preference keeps the same oak desk and cream paper in both themes. Window chrome and the surrounding desktop continue to follow the selected theme.

Current dark-paper trial uses deep navy stationery, ivory text and faint ruling while retaining the original oak desk. Browser inspection covered the subject paper list. Production release checks passed. This replaces the previous cream-in-both-themes appearance preference for the current trial.

Dark assessment background trial now uses muted forest-green writing felt with fine CSS texture and darkened edges. Navy paper remains unchanged. Browser inspection confirmed the paper list, and production release checks passed. Light appearance retains oak.

Leather mat integration replaces the background trials. Oak surrounds a rounded stitched bottle-green mat with cream stationery. Browser checks covered the subject paper list and resumed question in both themes, plus the original stamped result. All 130 aggregate tests passed. Final release gate passed at 52,269 bytes initial JS, 45,823 deferred JS and 15,937 CSS gzip. Screen-reader and zoom acceptance remain open.

Themed mat revision passed all 130 tests and the production release gate (52,273 bytes initial JS, 45,830 deferred JS, 16,433 CSS gzip). Browser inspection covered light brown/cream and dark green/navy paper lists and the navy stamped result. Folder view measured 482px client/scroll height with a 448px mat, confirming a full border without overflow in the standard window. Longer documents extend the mat. Appearance follows the existing theme toggle, with no additional setting.

Two-paper browser checks inspected navy score and review sheets at normal window width and cream overview/instruction sheets at maximized width. Start stays on the instruction sheet. Existing active-attempt protection remained visible when a retake conflicted with another running session. The first implementation iteration passed all 130 tests; final verification after splitting StudyOptions is recorded below.

Final two-paper verification passed all 130 tests and release checks. Gzip sizes were 52,277 bytes initial JS, 46,039 deferred JS and 16,668 CSS. No dependency changes. Full screen-reader and zoom acceptance remain pending.

No-scroll assessment browser measurements confirmed 482px viewport and 482px scroll height for compact setup and both sample answer-review pages, including light and dark results. Verified Previous/Next switches the visible question. Longer content and expanded sources retain a scroll fallback. Updated assessment integration coverage for one visible explanation, page navigation, boundary state and missed/flagged filters.

Final compact/paged assessment verification passed all 130 tests and the production release gate. Gzip sizes are 52,274 bytes initial JS, 46,188 deferred JS and 17,244 CSS. No scrolling is claimed only for the measured sample pages at normal text size, with long content and expanded details remaining scrollable.

Full-screen paper refinement passed all 9 assessment integration tests and release checks. Browser inspection at 1440 × 900 confirmed equal-height setup sheets fitting the viewport. At 1280 × 800, setup measured 698px client/scroll height. Results retain one-question review and were adjusted to share the header row between review title and filter. Small windows now stack papers with normal scrolling instead of shrinking text.

Active-sheet browser inspection confirmed folder tab expansion and Escape close at full screen. At 1280 × 800 the short fill-answer question measured 698px window client/scroll height and 299px question-body client/scroll height. Full screen uses prompt/answer columns and keeps action buttons outside the scrollable question body. Existing 130 tests passed before the new keyboard-folder regression; all 10 assessment tests including that regression passed before the final column wrapper. Final verification follows.

Final active-sheet verification passed all 131 tests and the production release gate. Gzip sizes were 52,276 bytes initial JS, 46,640 deferred JS and 18,143 CSS. Keyboard-folder coverage exercises open, Escape, focus return and question selection. Browser measurements cover the short fill-answer sample. Full assistive-technology and zoom acceptance remain open.

Centered-paper browser inspection confirmed the fixed 760px question sheet, right-hand folder and pin persistence across question navigation. The mat inscription, runner metadata and direct assessment snapshot button were removed. Pin state is visit-only. The export regression now uses the taskbar progress menu and validates the same committed snapshot.

Final centered/pinned assessment verification passed all 131 tests and release checks. Gzip sizes are 52,271 bytes initial JS, 46,732 deferred JS and 18,539 CSS. Export regression confirms committed answers via taskbar progress export; fixed assessments no longer mount the visible timer. Timing/scoring restore checks pass.

Connected-tab verification passed all 131 tests and the release gate. Browser geometry at 1440 × 900 measured a zero-pixel join from main paper to numbered sheet and numbered sheet to tab, with 95px mat-edge clearance. Immediate click hold/release was rechecked after the hover-delay refinement and returned true/false as intended. No header or pushpin remains.
