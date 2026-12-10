# CramOS

A Windows 11 inspired study desktop for first- to third-year students: reviewers, curated assessments and generated practice exams, with light/dark appearance and optional account sync planned.

The foundation, desktop/library and reviewer are implemented locally. Reviewers display sections, examples, summaries, accessible media, source attribution and optional ungraded self-checks. Assessments and practice exams currently open file overviews; their engine is next. Real subjects remain TBA. See the [implementation plan](docs/IMPLEMENTATION_PLAN.md) for delivery order and the [static mockup](mockup/index.html) for the visual reference.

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

`check` includes strict TypeScript, authored JSON validation, documentation checks, loader/route/window tests, answer-rule tests and reader/desktop DOM interactions. `build` validates content before generating `dist/`. Browser visual, native dialog, screen-reader and layout acceptance remain pending; DOM checks are not a browser audit. Generated content/validators and dependencies are ignored by Git; publish a complete production build, not individual source JSON files.

Authoring format: [DATA_FORMAT](docs/DATA_FORMAT.md). Setup and contribution workflow: [CONTRIBUTING](CONTRIBUTING.md). Keep each commit focused on one feature or coherent fix, with its related docs and checks.
