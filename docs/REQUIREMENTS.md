# CramOS requirements

Status: product specification, 11 December 2026. The app/content foundation, desktop/library, reviewer, fixed assessments, generated practice exams and durable guest saving are implemented locally. Accounts and cloud sync are deferred by the user; this is not the complete MVP. Track delivery in [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), including pending browser acceptance. The separate [HTML mockup](../mockup/index.html) remains a visual reference, not a working study engine.

## Decisions and open items

**Confirmed:** CramOS; calm periwinkle/navy theming with Windows-11-style centered taskbar; three horizontally centered entry choices for First Year, Second Year, Third Year; year-specific shortcuts; audience in years 1–3; four question types; elapsed running timer; optional forward-only exam mode; optional account with progress sync. Mobile layout is future scope. Inspiration: [ProzillaOS](https://os.prozilla.dev/) (inspected visually at `1280×800` for desktop icon grid, compact multi-window proportions, two-pane Start drawer, and layered app icons).

**Recommended defaults, open to revision:** JSON file authoring; Preact + TypeScript + Vite; bounded app windows with taskbar and Start launcher; assessment answers after submission; practice counts 1–50 with a suggested 20 where enough questions exist; 75% passing threshold; unlimited retakes; all-or-nothing scoring. These are design recommendations, not additional user approvals.

**Unresolved:** real subject/topic lists and material volume; content permissions and citations; final colors/wallpaper; hosting, domain, account provider, sign-in method, retention and account-removal policy. Example content is explicitly fictional sample material. Provider choice is required before delivering production sync. Small-screen optimization and offline content caching are future work, not implied by a performance goal.

**Desktop chrome:** no top bar in the study desktop. Use a decorative CramOS wallpaper wordmark, a 48px taskbar for appearance/save controls and window launchers, and a Start profile area for local progress and year switching. The chooser keeps its header. Account switching belongs in that profile area if accounts are implemented later; this layout change does not enable or provision accounts.

**Window manipulation:** allow title-bar movement and edge/corner resizing, with scoped keyboard alternatives, minimum sizes, taskbar/viewport bounds and existing snap/maximize recovery. Manual geometry is workspace-local and must not modify study responses, timing or progress records. Performance remains a measured target, not a guarantee on every device.

Current delivery decision: keep CramOS local-only for now. Browser-local saving and manual recovery export/import remain supported. No account provider or hosting service was selected. Proposed email one-time codes, retain-until-deletion and account-removal defaults were not accepted; the user wants different rules if accounts are revisited. Earlier account/sync requirements below describe future scope rather than current release work.

## Product and vocabulary

Optional dark mode is confirmed as an enhancement. Light remains the default. A keyboard-accessible toggle on the chooser and desktop switches the entire workspace immediately; remember the appearance choice on the current browser when storage is available. This preference does not require an account or alter study behavior. See [design](DESIGN.md#appearance-modes).

CramOS is a study workspace for first- to third-year students. A year choice filters the library; it is not an identity, account, or access-control boundary. Guests can use every study mode. Sign-in adds cross-device progress sync.

| Mode | Meaning | Public description |
| --- | --- | --- |
| Reviewer | Structured material with sections, examples, summaries and optional self-checks | Read and revisit a topic |
| Assessment | A curated, authored set reflecting formative/summative study material; preserves its authored selection | A curated check of understanding |
| Practice exam | A generated quiz assembled from approved bank questions and selected filters | Build a practice session |

“Generated” means question selection, not AI question generation. The assessment label does not assert official endorsement or obscure citations. Only distribute content the project is permitted to use; provenance remains accurate in author metadata. The site is a study aid, not an official examination service.

## Primary flows

1. Open CramOS → choose year → desktop Reviewers, Assessments or Practice app → choose subject → open material. Returning to the site shows the chooser again; the last year is highlighted.
2. Reviewer → read sections → optionally attempt local self-checks → reveal explanations → mark read. Self-checks do not create a scored assessment attempt.
3. Assessment → see authored count, threshold, reveal rules and navigation → optionally enable exam mode → start → answer/flag → confirm submission → results and missed-question review.
4. Practice exam → choose topics, difficulty, types and count → see eligible count → optionally enable exam mode → start a seeded selection → submit → results → retake with new selection.
5. Resume from Continue studying or a study app's subject view. Optional sign-in → explicitly offer to import guest history → sync; signing out returns to a separate guest namespace.

The three study modes and both utilities share one window and taskbar entry. Opening a material, returning to its list, resuming a session and starting a retake are local view changes.

Within Reviewers, browse module titles and subject descriptions by pointer or keyboard, or use the tabletop computer to search the selected year’s subjects by title, course code, topic or tag. The catalog shows matching subjects in a paged table with course codes, titles and module counts. Both paths open the same materials, and Back restores the originating page and subject link while available. Returning to the catalog also restores its query. See the [Reviewer library plan](REVIEWER_LIBRARY_PLAN.md) for off-term grouping and its curriculum dependencies.

## Mode behavior matrix

These are MVP defaults unless identified as configurable. Contract names and invariants live in [DATA_FORMAT.md](DATA_FORMAT.md). Both graded modes share one engine. “Exam mode” applies to either; it does not change the content type.

| Behavior | Reviewer | Assessment | Practice exam |
| --- | --- | --- | --- |
| Count | Authored sections and optional self-check IDs | Fixed, nonempty authored question ID list; 1–200 | User chooses integer 1–50; suggested min(20, eligible) |
| Too few | Show readable sections even without self-checks | Missing/invalid listed question blocks start; never truncate | Show eligible total and offer smaller count; never silently reduce or repeat questions; zero blocks start |
| Topic/difficulty/type filters | Browse/search; not scored | No user filters; authored set is authoritative | Select subsets; omitted/empty topic, difficulty, type, tag arrays mean any; nonempty dimensions combine with AND |
| Selection/order | Authored order | Authored selection; optional seeded order shuffle, off by default | Uniform seeded sample without replacement; shuffled question order by default |
| Choice shuffle | Off for self-checks | Configurable, on by default | Configurable, on by default; applies only to single/multi choice |
| Presentation | Continuous sections and section links | One question at a time | One question at a time |
| Answer controls | Same four renderers in self-check context | Radio, checkbox group, text blanks or native selects; answers editable until submission or forward commit | Same |
| Skip/flag | Not needed; self-check can remain unanswered | Skip and flag allowed; free mode can revisit | Same |
| Navigation | Section links; normal scrolling | Previous/Next and question navigator in free mode | Same |
| Exam mode | Not applicable | User opt-in before start; commit on Next, no backward edits or return to committed questions | Same |
| Timer | None | Elapsed HH:MM:SS from attempt start; no countdown or limit | Same |
| Pause/expiry | Not applicable | No pause, expiry or timed auto-submit; elapsed includes time away, minimized or closed | Same |
| Submit | Mark read is explicit | Confirmation lists unanswered items; submit anyway or return; final submission immutable | Same |
| Answer reveal | Optional self-check on request; first reveal locks that self-check until reset | After submission only | After submission only |
| Explanation/retry | Reveal with answer; reset one self-check for another try | Explanation after submit; a new attempt for retry | Same |
| Scoring | No aggregate score | All-or-nothing per question, weighted by positive integer points; unanswered = 0; no negative or partial credit | Same |
| Passing | Not applicable | Definition threshold, proposed default 75%; compare unrounded percentage | Same |
| Results | Read completion and optional self-check feedback | Points, percentage, threshold, elapsed time, item feedback, missed/flagged filters | Same |
| Retakes | Reset self-checks | Unlimited; same authored set, fresh seed if shuffle enabled | Unlimited; new selection seed, may overlap earlier attempts |
| Save/resume | Section position and explicit read marker | Autosave answers, flags, sequence, seed, mode and committed prefix; resume same snapshot | Same |
| Reset/completion | Clear read marker after confirmation | Reset abandons active attempt after confirmation; completion means submitted, independent of pass | Same |
| Empty/loading | Empty folder explains content TBA; section loading status | Start disabled while loading; clear retry on load failure | Same plus filters yielding zero results |
| Invalid/recovery | Invalid referenced self-check disabled with message; readable sections retained | Invalid content blocks start; interrupted save warns and supports retry/export of attempt data | Same |

### Forward-only exam mode

The setup explains the restriction before Start. Users may edit the current question. Next opens a confirmation (“Continue? You cannot return to this question”), including an unanswered warning when necessary. Confirming commits the current response, including a blank response. Cancelling keeps it editable. On the last question, Submit invokes the final confirmation and commits the remaining response atomically.

The navigator shows prior items as read-only status, with no jump action. Only the current item is interactive; future items cannot be jumped to. Flags are retained for post-submission review; they do not grant revisits. Browser Back, reload, alternate URLs, window close and sync must never lower the committed prefix or unlock answers. This is a client study rule, not tamper-proof examination security. Resume restores the next uncommitted item. Final submission may end early; future items score zero after confirmation.

### Persistence and account rules

Keep one active graded attempt per guest namespace or signed-in account across all years. Starting another requires Resume or explicit Abandon. Reviewer reading remains available alongside it. Persist on every meaningful change, before commit/submit and before navigation; debounce free text by at most 300 ms and flush on blur/pagehide where supported. Never show “Saved” before a successful write.

Guest data uses IndexedDB; settings such as the highlighted year may use localStorage. Storage blocked/full → visible “Progress isn't being saved” state; continue in memory only after acknowledgement, with downloadable attempt recovery data. Quarantine corrupt records and offer export/reset without discarding other valid history. Content changes do not silently rescore existing attempts: attempts contain versioned snapshots. See [ARCHITECTURE.md](ARCHITECTURE.md) for sync revisions and conflict handling.

The elapsed timer includes suspension. Derive from timestamps, never increment an authoritative counter each second. Reconcile local clock anomalies and mark timing uncertain; local timing is informational, not proctoring. No automatic submission on close, sign-out, clock changes or connectivity loss.

## Keyboard and assistive technology

Avoid global character shortcuts and browser/OS key overrides. All actions have visible buttons. No command runs while the user types except the field's normal native behavior.

| Action | Proposed control | Focus requirements | Exceptions |
| --- | --- | --- | --- |
| Move through interface | Tab / Shift+Tab | Native tab order; skip link first | Inactive/minimized window contents are inert and unfocusable |
| Open year/folder/file, activate action | Enter; Space for buttons | Focused button or link | Links keep normal browser behavior; no double-click requirement |
| Choose single option | Arrow keys, Space | Native radio group | No page navigation binding |
| Toggle multiple choice / flag | Space | Focused checkbox or flag toggle | No global Space handler |
| Fill blank | Normal text editing | Labeled input | Browser editing shortcuts preserved |
| Open/choose dropdown | Native select keyboard behavior | Focused select | Platform differences respected |
| Next/Previous/Submit | Tab to action, Enter/Space | Focused enabled action | Previous absent in forward-only mode; Enter in an input never submits globally |
| Dismiss menu or cancel dialog | Escape | Open menu/dialog | Does not close active attempt or submit; nonmodal study windows have explicit Close buttons |
| Search | Tab to labeled search field | Search control | Ctrl+F remains browser Find |
| Move a window | Drag its title bar; Escape cancels the drag | Title bar is the drag handle; Minimize, Maximize/Restore and Close stay buttons | No Move button, resize marker, or interception while typing or of Alt+Tab, Alt+F4, Ctrl+W or OS keys |
| Switch app window | Tab to taskbar button, Enter/Space | Labeled taskbar button | Minimized windows restore and receive heading focus |

Visible focus ring on every interactive element. Opening a window focuses its heading; closing restores its launcher. Modal confirmations trap focus, make background inert, support Escape to cancel and restore invoking control. Nonmodal windows are labeled regions, not modal dialogs. Screen readers receive title/section changes, save failures and submission summaries via polite live regions; timer updates are not live announcements. Question stems label their fieldsets, every blank/select has a distinct accessible label, errors are associated with fields, and state is never conveyed by color alone. Exact interaction tokens: [DESIGN.md](DESIGN.md).

## Requirements and acceptance criteria

| ID | Scope | Observable acceptance criteria |
| --- | --- | --- |
| CR-001 | MVP | Chooser shows three year buttons in one centered row at desktop width; opening each filters subjects by that year; empty year shows content TBA |
| CR-002 | MVP | Folder/file/taskbar actions work with mouse and keyboard; no essential action requires dragging |
| CR-003 | MVP | Reviewer displays multiple sections and explicit read completion; optional self-check reveal is separate from graded attempts |
| CR-004 | MVP | Assessment uses precisely its authored IDs; generated practice contains requested count without duplicates and rejects insufficient pools |
| CR-005 | MVP | All four question types render accessibly and produce exact scores defined in the contract; choice shuffle preserves ID-based answers |
| CR-006 | MVP | Free navigation preserves responses and flags; exam mode cannot revisit committed questions after reload, Back or resume |
| CR-007 | MVP | Graded attempt shows elapsed time, includes time away, has no countdown, pause or expiration submission |
| CR-008 | MVP | Pre-submit views never display answer keys/explanations; submission confirms blanks and produces immutable results |
| CR-009 | MVP | Successful saves survive reload with identical selection, order, mode and answers; failed writes never report Saved |
| CR-010 | Deferred | Guest works without sign-in; signed-in progress appears on a second device; one account cannot access another's progress; conflicts preserve both versions for explicit resolution |
| CR-011 | MVP | Invalid authored content fails validation with file and field errors; invalid graded sets cannot start |
| CR-012 | MVP | Full chooser→study→submit flow passes keyboard-only review, focus checks, screen-reader smoke check and contrast checks |
| CR-013 | MVP | Production bundle, load, interaction and memory budgets in architecture are measured on declared test hardware before performance claims |
| CR-014 | MVP | Only the requested subject bank is fetched; closed windows release subscriptions and mounted content; timer changes do not rerender the desktop |
| CR-016 | MVP | Dark mode toggles from chooser or desktop, covers every view and native field, and restores a saved choice on reload; blocked storage leaves the toggle usable for the current visit |
| CR-015 | Future | Phone/tablet layout, touch-specific multitasking, content offline caching/PWA, rich content editor, AI-generated questions, analytics, collaboration and proctoring require separate design approval |

## First implementation milestone

After planning review: establish the chosen toolchain and content validator, then ship a guest vertical slice with the three-year chooser, one clearly labeled sample subject, one reviewer and one single-choice assessment with save/resume and results. This is an implementation milestone, not the complete MVP; four types, generated practice and optional account sync remain MVP release requirements.
