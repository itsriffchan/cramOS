# Contributing to CramOS

CramOS has a runnable Preact/TypeScript/Vite foundation, authored sample content and a static desktop design reference. Read the [implementation plan](docs/IMPLEMENTATION_PLAN.md), [requirements](docs/REQUIREMENTS.md), [design](docs/DESIGN.md), [JSON contract](docs/DATA_FORMAT.md) and [architecture](docs/ARCHITECTURE.md). Developers and study-content authors share the same contract; a visual change must not quietly change grading or answer-reveal rules.

## Prerequisites and current setup

For the mockup, use a desktop browser and open `mockup/index.html` directly. It is self-contained and needs no server, package install or remote assets. Year selection and previews are illustrative; accounts, scoring and saved progress are not implemented. Real subjects remain TBA.

Use **Dark mode** in the chooser header or the moon button beside the desktop taskbar clock to preview the optional dark appearance. Light is the default; only the theme preference is remembered in browser storage when available. The desktop has no top bar: Start contains the Guest/local-progress profile and Switch year action, and the wordmark is part of the wallpaper. For visual changes, check both themes across explorer, study controls, results and dialogs, including focus and selection states. Theme switching must preserve the current study view and responses.

Use Node 24.14.1 from `.nvmrc` (or a newer compatible Node 24 patch). From the repository root:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The app includes year selection, light/dark appearance, desktop folders and bounded windows. Reviewer files open the reader with sections, examples, summaries, media, citations and self-checks. Assessments and generated practice open setup and the shared graded session. Practice setup loads its referenced banks for filter/count preview. Reviewer positions/read marks and both graded modes persist in IndexedDB; self-check answers remain visit-only. Do not open root `index.html` directly: it needs the dev server or a production build. The standalone mockup still opens directly.

| Command | Purpose |
| --- | --- |
| `npm run check` | Planning checks, strict typecheck, content validation and all current tests |
| `npm run check:planning` | Markdown targets, documentation fixtures and mockup script syntax |
| `npm run typecheck` | Application, scripts and tests under strict TypeScript |
| `npm run validate:content` | Strict JSON, authored schemas, semantic references, Markdown/media checks |
| `npm test` | Content/build/loader tests, route/window rules and DOM interactions |
| `npm run generate:validators` | Compile the authored/manifest schemas into browser validation functions |
| `npm run build:content` | Validate and generate hashed content plus a manifest |
| `npm run build` | Typecheck, generate valid content and build the app into `dist/` |
| `npm run check:release` | Build, then verify the shipped asset graph, content/media integrity and gzip budgets |
| `npm run measure:selection` | Node-only 1,000-question validation/sampling diagnostic; run without competing tests/builds |
| `npm run preview` | Serve an existing production build locally |

On Windows PowerShell, use `npm.cmd` in place of `npm` if execution policy blocks `npm.ps1`. No lint or real-browser test script is configured yet. `npm run dev` generates validators and content on startup: after changing authored JSON, rerun `npm run build:content` (or restart dev); after changing schemas, regenerate validators too. `typecheck` and `test` generate validators automatically. Do not edit generated `public/content/`, `src/content/generated/` or `dist/`; they are ignored. The library consumes the validated manifest and fetches documents on demand. CI runs `npm ci`, `npm run check` and `npm run check:release`; a local pass does not mean GitHub CI has run. The [release report](docs/RELEASE_CHECKS.md) defines budget accounting, dependency findings and pending native-browser acceptance.

DOM integration tests use development-only JSDOM and Testing Library. The pinned development dependency fake-indexeddb simulates IndexedDB transactions and is excluded from production assets. They exercise keyboard activation, focus restoration, Back/deep links, window lifecycle, storage failures and load retries, but cannot establish actual layout, native modal trapping, screen-reader behavior or perceived performance. Verify desktop rendering at 1280×800 and 1440×900 in both themes when browser access is available. No essential action requires dragging; saved snap/maximize choices are relative to the viewport.

## Development workflow

Make a focused branch/change with a clear problem and observable result. Check existing work before editing; preserve unrelated changes. Use plain CSS tokens and typed domain boundaries; pure engine rules do not belong in JSX. Prefer one shared study engine over separate assessment/practice implementations. Do not add a state, animation or component library without a concrete need and size review.

Consult the architecture's contributor recipes before adding modules. New product behavior or question types requires a contract update first. Preserve stable IDs and attempt snapshots; never silently reinterpret historical results. Update relevant requirements, examples and contributor instructions in the same change. Proposed defaults are subject to review, not established user decisions.

## Study-content authoring

These directories hold the five documented examples from DATA_FORMAT and additional sample reviewers, assessments and generated practice exams for the local preview. Add authored files here, and keep documented examples synchronized with the fixture files when changing their contracts.

| Task | Path and process |
| --- | --- |
| Add a subject | `content/subjects/<id>.json`: title, yearLevels 1–3 and stable topic IDs. Actual subject names need owner confirmation |
| Add a reviewer | `content/reviewers/<id>.json`: ordered sections, examples and summary; link existing same-subject self-check IDs |
| Add questions | `content/banks/<id>.json`: supported type, points, key, rationale, topics, difficulty and sources; increment revision |
| Add assessment | `content/definitions/<id>.json`: fixed same-subject question IDs, authored settings and public description |
| Add practice exam | Same directory: bank IDs, allowed filters/count range and explicit settings; generation samples existing questions |
| Add media | `content/media/`: accessible image text and source/license record; no unlicensed copied icons or exam pages |

Use valid UTF-8 JSON without comments or trailing commas. Single and multiple choice answers refer to stable choice IDs, not letters/positions. Fill blanks define exact accepted strings and normalization; dropdown slots have stable option IDs. In MVP all question types use all-or-nothing points, including multi-choice/blank/dropdown groups. Do not put “option A” or “all of the above” into shuffled answer sets.

Independently solve each question, compare its key with the cited source and confirm that the explanation supports that key. Have another knowledgeable person review consequential/ambiguous questions before publication. Check plausible distractors, consistent difficulty and whether a generated pool has enough eligible questions. Inspect empty results and insufficient-count feedback; never duplicate questions to fill a set. Preserve actual provenance without implying official endorsement. Public “Assessment” wording does not waive permissions or source accuracy.

Only contribute material you have permission to distribute. Record creator, source location, license/permission and necessary attribution. A URL alone is not permission. Avoid third-party Windows/Netflix/ProzillaOS asset extraction; use original assets or appropriately licensed replacements. Project-wide release license is undecided, so do not infer a blanket redistribution license from the examples.

## Validation and preview

The five authored-content schemas, generated-manifest schema and semantic author validator are implemented. Run `npm run validate:content`; errors identify a file, JSON pointer and corrective message. The browser loader also rejects malformed JSON, duplicate keys, invalid schemas and conflicting manifest/resource identities before returning typed data. Cross-bank question/source semantics remain build-validated; the loader does not fetch every bank to repeat global validation. The private `schemas/attempt.schema.json` and owner-scoped IndexedDB repository are implemented. Author validation and the step-3 safe renderer are separate checks; never use one as a replacement for the other.

The reader now implements that safe renderer: Marked provides tokens, and an allowlist creates escaped Preact nodes. Raw HTML, Markdown image syntax and non-HTTPS links cannot become active content. Add images with the structured `media` field, meaningful alt text, dimensions and a valid source ID. Paths resolve under the application base, including `/cramos/`; unavailable images keep an accessible description. The original sample SVG demonstrates this path. Do not use `innerHTML` for study content.

For self-check changes, verify all four native controls, exact choice-ID/set matching, blank normalization, complete dropdown maps, reveal-lock/reset behavior, source attribution, failure/retry and no aggregate grade/attempt creation. `engine/answers.ts` and `QuestionFields` are shared with assessments. Generated reviewer resource metadata lists the banks containing its self-checks; banks are fetched only after Open self-checks. Read marks, section and pixel position save by reviewer ID/revision; self-check answers/reveal locks remain in a bounded visit store. A new revision starts a new reading record; older records are retained.

For assessments, verify storage failure acknowledgement, full fixed-list resolution on Start, exact weighted scores, unrounded passing comparisons, shuffle stability, timing anomalies, free navigation, flagging, forward-only cancel/commit, early submission, hidden keys before submit, immutable results and fresh retakes. Exercise close/minimize/year navigation and the one-active-session rule. The App owns the draft/save coordinator; transitions live in `engine/attempt.ts`, not JSX. Timer sampling does not notify store subscribers every second. Recovery exports contain versioned AttemptV1 records, read progress and isolated recovery copies. Imports validate the entire file before an atomic restore; conflicting copies and active-session conflicts never silently overwrite. Test IndexedDB transactions, not only an in-memory repository mock.

Assessment DOM tests use a minimal dialog open/close shim because JSDOM has no native implementation. They verify application actions, cancellation and focus restoration; they cannot verify modal focus trapping or background inertness. Real-browser keyboard/modal/visual acceptance remains required.

Preview reviewer headings/reading width, all question controls, reveals and results through the real application once those steps are implemented. The standalone HTML is only a design preview: it cannot verify authored-bank loading, score correctness, timers or sync. Never claim a browser check or build passed merely because the planning checker succeeded.

For practice changes, verify authored restrictions cannot be broadened, OR within topic/difficulty/type groups, AND across groups, all-tag matching, empty groups meaning any, stable canonical ID order and seeded sampling without replacement. Validate the entire bank before filtering: an invalid excluded question must still block setup. Check initial suggested counts versus explicitly requested counts, min/max/fractional/empty counts, zero matches, explicit smaller-count acceptance, retry/abort and no unrelated-bank fetch. Confirm both modes share the active limit, save/restore and scoring, and practice retakes preserve earlier results with a new seed.

## Durable progress workflow

The save indicator in the chooser header or desktop taskbar reports Loading, Ready, Saving, Saved, Failed or temporary use. On the desktop, its tools open upward and remain available even if progress loading fails before the windows open. Saved appears only after transaction completion. Answer drafts update immediately; text writes debounce 250 ms and flush on blur. Navigation, forward commit, submit and abandon await a save, preserve locks and leave the old state in place on failure. Browser close is best-effort: wait for Saved and export a backup. Do not promise pending writes survive forced termination.

`src/persistence/records.ts` validates schemas, keys, references, score consistency and immutable revisions. `indexedDb.ts` creates database version 1 transactionally, enforces owner/CAS/active rules, quarantines corrupt copies without deleting valid history and rejects unknown database versions. No previous durable database existed; the supported legacy migration is an explicit version-1 visit-export import. Retry preserves drafts; temporary mode never overwrites disk. Recovery downloads include private learner answers and should be handled accordingly.

## Accessibility and relevant checks

- UI changes: keyboard-only chooser → folder → study → results; visible focus and focus restoration; native radio/checkbox/select behavior; dialog cancel; readable zoom; contrast; reduced motion. Confirm controls do not override browser shortcuts or text entry.
- Study behavior: appropriate scoring cases for all four types, exact-set multi-choice, normalized blank answers, stable IDs under shuffle, filter/count bounds and deterministic resume.
- Navigation/timing: free edits versus committed forward-only prefix; Back/reload/close cannot unlock; elapsed time includes absence and never becomes a countdown; confirmation before submit with blanks.
- Persistence/accounts: quota/corruption and save-failure states; guest/account isolation, opt-in import, two-device revisions and conflicts; no cross-user access. Account provider must be chosen before testing actual sync.
- Content-only changes: schema/reference validation, accurate sources, independent answer review and rendered preview once the reader exists. Run relevant build checks; do not rerun unrelated suites without reason.

Desktop is the current layout scope. Do preserve browser zoom, scrolling and accessible controls. Phone/tablet design and full offline availability remain future features.

Window movement changes require geometry bounds and lifecycle tests, plus manual pointer capture/cancel, title-bar control clicks, viewport shrink and taskbar clearance in both themes when browser access is available. Pointer samples belong in refs and one pending animation frame, not in the study store or per-move Preact/storage updates. Verify answers and focus survive layout changes. Manual geometry remains in memory; persistent layout preferences still restore only snap/maximize choices.

## Pull requests and reports

A PR should explain the problem, resulting behavior, relevant requirement IDs, what was checked, and material limitations. Include before/after screenshots for visual work when capture is available; cite sources for content corrections. Mention contract migrations, account changes or performance impact when applicable. Avoid claiming commands exist before they are verified.

For a bug, include year/content ID, browser, steps, expected/actual behavior, navigation mode and save/sync state. Use fictional examples or remove learner identities/tokens before sharing records. For a feature, explain the study need and how it fits the MVP/future boundary; specify effects on JSON, keyboard access and persistence.
