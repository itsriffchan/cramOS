# Contributing to CramOS

CramOS is currently a planning repository with a static desktop mockup. Read the [requirements](docs/REQUIREMENTS.md), [design](docs/DESIGN.md), [JSON contract](docs/DATA_FORMAT.md) and [architecture](docs/ARCHITECTURE.md). Developers and study-content authors share the same contract; a visual change must not quietly change grading or answer-reveal rules.

## Prerequisites and current setup

For the mockup, use a desktop browser and open `mockup/index.html` directly. It is self-contained and needs no server, package install or remote assets. Year selection and previews are illustrative; accounts, scoring and saved progress are not implemented. Real subjects remain TBA.

Use **Dark mode** in the chooser or desktop header to preview the optional dark appearance. Light is the default; only the theme preference is remembered in browser storage when available. For visual changes, check both themes across explorer, study controls, results and dialogs, including focus and selection states. Theme switching must preserve the current study view and responses.

Node is available in the current workspace. From the repository root, run the existing planning check:

```sh
node tools/check-planning.cjs
```

That checks local Markdown targets, embedded JSON fixture structure/references and selected invariants, and JavaScript syntax in the mockup. It does not render the page or replace future schema validation, application tests or an accessibility audit.

Application initialization is pending: there is no `package.json`, lockfile or application source. Install, dev server, content validation, typecheck, lint, test, build and production preview commands are **not available yet**. After an implementation request, initialize the proposed Preact/TypeScript/Vite stack, choose a compatible Node LTS, pin it, commit the lockfile, verify scripts, and update this file plus AGENTS. Do not install into the planning repository just to preview the HTML.

## Development workflow

Make a focused branch/change with a clear problem and observable result. Check existing work before editing; preserve unrelated changes. Use plain CSS tokens and typed domain boundaries; pure engine rules do not belong in JSX. Prefer one shared study engine over separate assessment/practice implementations. Do not add a state, animation or component library without a concrete need and size review.

Consult the architecture's contributor recipes before adding modules. New product behavior or question types requires a contract update first. Preserve stable IDs and attempt snapshots; never silently reinterpret historical results. Update relevant requirements, examples and contributor instructions in the same change. Proposed defaults are subject to review, not established user decisions.

## Study-content authoring

The following directories are planned, not currently populated. Until implementation, edit the fixture examples in DATA_FORMAT if proposing a contract change.

| Task | Future path and process |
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

During implementation, add the six planned schemas and semantic validator specified in DATA_FORMAT. Authoring checks must catch duplicate IDs/JSON keys, broken subject/topic/question/source references, invalid keys, unsafe Markdown/media paths, conflicting settings and unsupported versions. Errors should identify file, JSON pointer and fix. Update verified commands here when that tooling exists.

Preview reviewer headings/reading width, all question controls, reveals and results through the real application once available. The present HTML is only a design preview: it cannot verify authored-bank loading, score correctness, timers or sync. Never claim a schema, browser check or build passed merely because the planning checker succeeded.

## Accessibility and relevant checks

- UI changes: keyboard-only chooser → folder → study → results; visible focus and focus restoration; native radio/checkbox/select behavior; dialog cancel; readable zoom; contrast; reduced motion. Confirm controls do not override browser shortcuts or text entry.
- Study behavior: appropriate scoring cases for all four types, exact-set multi-choice, normalized blank answers, stable IDs under shuffle, filter/count bounds and deterministic resume.
- Navigation/timing: free edits versus committed forward-only prefix; Back/reload/close cannot unlock; elapsed time includes absence and never becomes a countdown; confirmation before submit with blanks.
- Persistence/accounts: quota/corruption and save-failure states; guest/account isolation, opt-in import, two-device revisions and conflicts; no cross-user access. Account provider must be chosen before testing actual sync.
- Content-only changes: schema/reference validation once implemented, accurate sources, independent answer review and rendered preview. Run relevant build checks when available; do not rerun unrelated suites without reason.

Desktop is the current layout scope. Do preserve browser zoom, scrolling and accessible controls. Phone/tablet design and full offline availability remain future features.

## Pull requests and reports

A PR should explain the problem, resulting behavior, relevant requirement IDs, what was checked, and material limitations. Include before/after screenshots for visual work when capture is available; cite sources for content corrections. Mention contract migrations, account changes or performance impact when applicable. Avoid claiming commands exist before they are verified.

For a bug, include year/content ID, browser, steps, expected/actual behavior, navigation mode and save/sync state. Use fictional examples or remove learner identities/tokens before sharing records. For a feature, explain the study need and how it fits the MVP/future boundary; specify effects on JSON, keyboard access and persistence.
