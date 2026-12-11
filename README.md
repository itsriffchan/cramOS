# CramOS

A Windows 11 inspired study desktop for first- to third-year students: reviewers, curated assessments and generated practice exams, with light/dark appearance and browser-local progress.

The foundation, desktop/library, reviewer, fixed assessments, generated practice exams and durable guest progress are implemented locally. Reviewers include optional ungraded self-checks. Assessments support all four question types, exact scoring, an elapsed timer, flags, free navigation or forward-only exam mode, and results review. Practice exams use the same graded engine and saving rules. Current scope is local-only; accounts and cloud sync are deferred. Real subjects remain TBA. See the [implementation plan](docs/IMPLEMENTATION_PLAN.md) for delivery order and the [static mockup](mockup/index.html) for the visual reference.

Use Node 24.14.1 from `.nvmrc`, then:

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. On Windows PowerShell, use `npm.cmd` if `npm.ps1` is blocked. Choose a year → sample subject → Reviewers → A small study routine. Use section navigation, Mark as read, and Open self-checks to try all four question types. Reveal shows the answer/explanation and locks that check until Reset. Read marks and reading position save on this browser; self-check answers remain temporary for the current visit. Clearing a read mark requires confirmation. Dark mode and window controls remain available. Open `mockup/index.html` directly for the original visual reference.

```sh
npm run check
npm run check:release
npm run preview
```

To try an assessment: choose a year → sample subject → Assessments → Study routine assessment. Choose optional exam mode, then Start. Next in exam mode requires confirmation and permanently locks the previous answer. Submit confirms unanswered/incomplete questions and reveals scores, answers, explanations and sources. Continue studying reopens the active session, including after closing its window or switching years. Only one assessment can be active at once.

Drag an app's title bar to move it. Escape cancels a drag. Restore a maximized window before dragging. Manual layouts survive minimize/close and maximize/restore in the current year workspace; reloading or switching years resets them. Windows stay above the taskbar, and layout changes keep study answers intact.

Answers, order, flags, committed answers, elapsed time and results save in IndexedDB on this browser. Wait for Saved before leaving; free text saves after at most 250 ms of inactivity, with a flush on blur. Continue studying lists the active session and submitted/abandoned history. Saved links open the original snapshot even when the definition changes or disappears. Retakes keep previous results.

Open progress saving at the left of the desktop taskbar (or in the chooser header) to export recovery JSON. Use the theme button beside the clock for dark mode, and open Start for the Guest/local-progress profile and Switch year. The CramOS wordmark sits in the wallpaper; there is no desktop top bar. Continue studying accepts recovery imports, including older visit exports. Conflicting copies never overwrite newer saves. Storage failures offer Retry or explicitly acknowledged temporary use; export before leaving temporary mode. Damaged/unsupported records are isolated with export and per-record reset. Browser data can be cleared or evicted, and a pending write may not finish if the browser is forcibly closed. Accounts/cloud sync are deferred by user choice; use export/import to transfer progress manually. Sign-in and retention policies remain undecided. Full offline content caching remains future work.

To build a practice exam: choose a year, open the sample subject, then Practice exams and Build a study routine practice exam. Opening setup loads only its referenced subject banks. Narrow topics, difficulty, question types or tags and choose a whole count within the file range (at most 50). Empty filter groups mean any; all selected tags must match. The eligible count updates immediately. Start is blocked for zero/insufficient matches; Use N questions explicitly accepts a smaller count. Counts never silently shrink after changing filters.

Practice has the same elapsed timer, flags, optional forward-only mode, save/resume, result review and recovery support as assessments. Each session has no repeated question. Retakes keep previous results and use a new seed; they may overlap earlier selections. Retake setup reuses the last saved count/filters but blocks unavailable options until you clear them.

`check` includes strict TypeScript, authored JSON validation, documentation checks, loader/route/window tests, engine/IndexedDB transaction tests and reader/assessment/recovery/desktop DOM interactions. `build` validates content before generating `dist/`. Browser visual, native dialog, screen-reader and layout acceptance remain pending; DOM checks are not a browser audit. Generated content/validators and dependencies are ignored by Git; publish a complete production build, not individual source JSON files.

Authoring format: [DATA_FORMAT](docs/DATA_FORMAT.md). Setup and contribution workflow: [CONTRIBUTING](CONTRIBUTING.md). Keep each commit focused on one feature or coherent fix, with its related docs and checks.

Release engineering: `npm run check:release` builds and verifies asset/content integrity and gzip budgets; `npm run measure:selection` runs a Node-only 1,000-question diagnostic. See the [release report](docs/RELEASE_CHECKS.md) for measurements and outstanding browser, accessibility, performance and dependency checks. Sample content remains in place by choice; this is not public-release approval.
