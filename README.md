# CramOS

A Windows 11 inspired study desktop for first- to third-year students: reviewers, curated assessments and generated practice exams, with light/dark appearance and optional account sync planned.

The foundation, desktop/library, reviewer and fixed assessments are implemented locally. Reviewers include optional ungraded self-checks. Assessments support all four question types, exact scoring, an elapsed timer, flags, free navigation or forward-only exam mode, and results review. Generated practice exams remain file overviews until step 6. Real subjects remain TBA. See the [implementation plan](docs/IMPLEMENTATION_PLAN.md) for delivery order and the [static mockup](mockup/index.html) for the visual reference.

Use Node 24.14.1 from `.nvmrc`, then:

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. On Windows PowerShell, use `npm.cmd` if `npm.ps1` is blocked. Choose a year → sample subject → Reviewers → A small study routine. Use section navigation, Mark as read, and Open self-checks to try all four question types. Reveal shows the answer/explanation and locks that check until Reset. Read marks, section position and self-checks are temporary for the current visit, including close/reopen; reloads clear them. Dark mode and window controls remain available. Open `mockup/index.html` directly for the original visual reference.

```sh
npm run check
npm run build
npm run preview
```

To try an assessment: choose a year → sample subject → Assessments → Study routine assessment. Choose optional exam mode, acknowledge visit-only progress, then Start. Next in exam mode requires confirmation and permanently locks the previous answer. Submit confirms unanswered/incomplete questions and reveals scores, answers, explanations and sources. Continue studying reopens the active session, including after closing its window or switching years. Only one assessment can be active at once.

Assessment state and results are also visit-only: reload/browser close clears them. Setup requires acknowledgement before starting; no save success is claimed. Download session snapshot exports a JSON copy for your records, with no import/resume support yet. Durable storage and reload recovery are step 5. Retakes start fresh; the visit store retains the latest session for up to 20 definitions, including the active session.

`check` includes strict TypeScript, authored JSON validation, documentation checks, loader/route/window tests, engine tests and reader/assessment/desktop DOM interactions. `build` validates content before generating `dist/`. Browser visual, native dialog, screen-reader and layout acceptance remain pending; DOM checks are not a browser audit. Generated content/validators and dependencies are ignored by Git; publish a complete production build, not individual source JSON files.

Authoring format: [DATA_FORMAT](docs/DATA_FORMAT.md). Setup and contribution workflow: [CONTRIBUTING](CONTRIBUTING.md). Keep each commit focused on one feature or coherent fix, with its related docs and checks.
