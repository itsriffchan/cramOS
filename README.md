# CramOS

A Windows 11 inspired study desktop for first- to third-year students: reviewers, curated assessments and generated practice exams, with optional dark appearance and account sync planned.

The application/content foundation is implemented. The desktop and study engine are next; real subjects remain TBA. See the [implementation plan](docs/IMPLEMENTATION_PLAN.md) for delivery order and the [static mockup](mockup/index.html) for the visual reference.

Use Node 24.14.1 from `.nvmrc`, then:

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. On Windows PowerShell, use `npm.cmd` if `npm.ps1` is blocked. The current app offers year selection, light/dark appearance and an empty subject view. It is not yet a working assessment app. Open `mockup/index.html` directly for the broader interactive visual prototype.

```sh
npm run check
npm run build
npm run preview
```

`check` includes strict TypeScript, authored JSON validation, documentation checks and content tests. `build` validates content before generating `dist/`. Generated content and dependencies are ignored by Git; publish a complete production build, not individual source JSON files.

Authoring format: [DATA_FORMAT](docs/DATA_FORMAT.md). Setup and contribution workflow: [CONTRIBUTING](CONTRIBUTING.md). Keep each commit focused on one feature or coherent fix, with its related docs and checks.
