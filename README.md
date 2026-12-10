# CramOS

A Windows 11 inspired study desktop for first- to third-year students: reviewers, curated assessments and generated practice exams, with light/dark appearance and optional account sync planned.

The foundation and desktop/library navigation are implemented locally: year selection, subject folders, search/sorting, breadcrumbs, taskbar, Start launcher and bounded windows. Files open validated overviews; the reader and assessment engine come next. Real subjects remain TBA. See the [implementation plan](docs/IMPLEMENTATION_PLAN.md) for delivery order and the [static mockup](mockup/index.html) for the visual reference.

Use Node 24.14.1 from `.nvmrc`, then:

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. On Windows PowerShell, use `npm.cmd` if `npm.ps1` is blocked. Choose a year and open the sample subject to explore its folders. Dark mode is available in the header. Window controls support minimize, maximize/restore, close and left/center/right positioning; the taskbar restores windows. Reading, scoring and saved study sessions are still planned. Open `mockup/index.html` directly for the original visual reference.

```sh
npm run check
npm run build
npm run preview
```

`check` includes strict TypeScript, authored JSON validation, documentation checks, loader/route/window tests and DOM interaction tests. `build` validates content before generating `dist/`. Browser visual, native dialog, screen-reader and layout acceptance remain pending; DOM checks are not a browser audit. Generated content/validators and dependencies are ignored by Git; publish a complete production build, not individual source JSON files.

Authoring format: [DATA_FORMAT](docs/DATA_FORMAT.md). Setup and contribution workflow: [CONTRIBUTING](CONTRIBUTING.md). Keep each commit focused on one feature or coherent fix, with its related docs and checks.
