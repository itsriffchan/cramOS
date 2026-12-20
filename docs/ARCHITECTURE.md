# CramOS architecture

Status: foundation, desktop/library, reviewer, fixed assessments, generated practice exams and durable guest progress implemented locally; browser visual acceptance is pending. Read [implementation plan](IMPLEMENTATION_PLAN.md), [requirements](REQUIREMENTS.md), [design](DESIGN.md) and the authoritative [data contract](DATA_FORMAT.md). Current code includes guarded routes, validated content loading, reader/self-checks, assessment setup/runner/results, pure grading/navigation/timing, themes and tests. Optional account services are deferred by the user; current delivery is local-only.

## Technology recommendation

Use **Preact + TypeScript + Vite**, plain CSS tokens and a small URL-state router. Preact prioritizes a small runtime and efficient rendering in its [project goals](https://preactjs.com/about/project-goals/). Vite supports a Preact/TypeScript template and a static production build in its [official guide](https://vite.dev/guide/). These are reasons for this recommendation, not evidence that CramOS already meets its performance targets.

The desktop is an interactive application with shared window, attempt and navigation state. A small application shell suits that workload. Astro's [islands model](https://docs.astro.build/en/concepts/islands/) is attractive for mostly static pages, but this product would hydrate most of its desktop; introducing another rendering layer has limited benefit here. Avoid choosing a framework based on universal “fastest” claims. Measure representative content, device and network conditions. `ModeApp` serves Assessments and Practice, and `ReviewerLibrary` renders shelves, catalog results and subject materials in the same window. The shelves and catalog use manifest metadata. Catalog search and return focus live in the window’s in-memory navigation. Mode routes include `/#/year/<year>/app/<collection>`, its `/subject/<id>` suffix, and `/#/year/<year>/app/reviewers/catalog`. Existing bookmarks, including legacy Reviewer collections, remain valid. `UtilityApp` and `SubjectApp` provide utility and remaining legacy views in that window.

Use static hosting/CDN for versioned content and compiled assets; provider and domain remain undecided. Optional accounts require a managed identity service and private progress API/store with per-user authorization. Keep that behind adapters so the guest experience has no network dependency beyond loading content. No bespoke application server is required for content browsing; account sync is a real service, not localStorage pretending to be a server. Provider selection and privacy policy are launch prerequisites, not reasons to invent credentials or deploy infrastructure during planning.

Tooling now uses npm with a pinned lockfile, Node 24.14.1, Preact 11.3.0, TypeScript 7.0.2 and Vite 8.4.2. Ajv 8.20.0 handles Draft 2020-12 schemas, jsonc-parser rejects duplicate keys/invalid JSON, and marked tokenizes author Markdown for validation. The content test suite uses Node's test runner through tsx, avoiding a separate test framework at this stage. Add browser tests when the desktop/study flows exist. Official implementation references: [Preact](https://preactjs.com/guide/v11/getting-started/), [Vite](https://vite.dev/guide/), [Ajv](https://ajv.js.org/json-schema.html).

## Proposed repository map

This remains the target layout. Desktop modules now live in `src/features/desktop/` (`Desktop`, `ModeApp`, `YearChooser`, `FileOverview`, pure `windows.ts`, `library.ts`, device `preferences.ts`); shared chrome, original icons and dialogs are in `src/ui/`. Current content plumbing adds `src/content/loader.ts`, generated standalone browser validators and `scripts/generate-validators.ts` to the build-time validation pipeline. Reader, engine and guest persistence modules are implemented as described below; generated practice shares the study feature and engine modules; account modules remain planned. No empty future feature stubs are created.

```text
CramOS/
├── index.html                       # Existing Vite entry
├── package.json / package-lock.json  # Existing toolchain and locked dependencies
├── src/
│   ├── main.tsx                     # Mount app, global error boundary
│   ├── app/
│   │   ├── App.tsx                  # Year chooser and desktop composition
│   │   ├── routes.ts                # URL parse/serialize and route guards
│   │   └── bootstrap.ts             # Content manifest, stores, adapter injection
│   ├── features/
│   │   ├── desktop/                 # Chooser, shortcuts, taskbar, Start launcher
│   │   │   ├── Desktop.tsx
│   │   │   ├── ModeApp.tsx          # Subject and material selection, search and sorting
│   │   │   └── windowStore.ts       # Focus, bounded layout and window lifecycle
│   │   ├── reviewers/              # Reader, sections, read markers/self-checks
│   │   ├── study/
│   │   │   ├── StudyWindow.tsx      # Shared assessment/practice session UI
│   │   │   ├── StudySetup.tsx       # Resolved settings, filters, exam mode notice
│   │   │   ├── QuestionRenderer.tsx # Discriminated type dispatch only
│   │   │   ├── questions/          # Four focused native-control renderers
│   │   │   ├── QuestionNavigator.tsx
│   │   │   └── Results.tsx
│   │   ├── practice/               # Generated selection configuration UI
│   │   └── accounts/               # Optional sign-in, import, sync/conflict UI
│   ├── engine/                     # Pure domain logic; no Preact or storage APIs
│   │   ├── selection.ts            # Filtering, seeded sampling and choice order
│   │   ├── scoring.ts              # Exact rules for every supported type
│   │   ├── transitions.ts          # Answer, flag, commit, submit, abandon guards
│   │   └── timing.ts               # Timestamp-derived elapsed time, clock anomalies
│   ├── content/
│   │   ├── loader.ts               # Fetch versioned subject bundles on demand
│   │   ├── validation.ts           # Schema + semantic validation, useful errors
│   │   ├── markdown.ts             # Restricted Markdown sanitization
│   │   └── index.ts                # Subject/topic/question relationship indexes
│   ├── persistence/
│   │   ├── progressRepository.ts   # Port for attempt/read progress transactions
│   │   ├── indexedDbRepository.ts  # Guest/auth owner namespaces and migrations
│   │   ├── syncService.ts          # Revision checks, queue and conflict handling
│   │   └── remoteProgress.ts       # Provider-specific authenticated adapter
│   ├── ui/                         # Buttons, windows, dialogs, focus utilities
│   ├── types/                      # Contract unions and validated domain types
│   ├── utils/                      # Shared small helpers only when reused
│   └── styles/                     # Tokens, shell layout and readable content CSS
├── content/
│   ├── subjects/                   # One subject JSON per file
│   ├── reviewers/                  # Reviewer JSON
│   ├── banks/                      # Shared question banks
│   ├── definitions/                # Assessment and generated practice JSON
│   └── media/                      # Original/licensed images + attribution manifest
├── schemas/                        # Five authored schemas + manifest; attempt schema later
├── scripts/                        # Existing content discovery/validation/build scripts
├── public/content/                 # Generated manifest/versioned bundles; do not edit
├── tests/
│   ├── engine/                     # Scoring, selection, transitions, timing
│   ├── content/                    # Fixtures and invalid-reference cases
│   ├── persistence/                # Migration, isolation, conflicts, quota failures
│   └── e2e/                        # Keyboard, resume, forward-only, guest/auth flows
├── tools/check-planning.cjs         # Existing checks of docs/examples/mockup syntax
├── mockup/index.html               # Existing standalone visual prototype
├── docs/                           # REQUIREMENTS, DESIGN, DATA_FORMAT, ARCHITECTURE
├── AGENTS.md
└── CONTRIBUTING.md
```

Prefer cohesive feature files. Split a component when it gains an independent responsibility or reusable contract, not to meet a line-count target. Avoid one giant desktop component, one-file-per-trivial-function sprawl, global event buses and multiple overlapping state libraries.

## Dependency boundaries

UI → feature orchestration → engine and repository interfaces. Engine imports only validated domain types and pure helpers. Content loader validates untrusted JSON before exposing typed data. Storage adapters may call browser APIs; pure scoring and selection may not. Provider SDKs are confined to account/remote adapters and loaded only when sign-in/sync is used. No view contains its own scoring or timer authority.

One active attempt store drives both assessment and practice UI. Practice adds setup filters and generated selection, not a second quiz engine. Reviewer self-checks reuse question renderers and scoring primitives but never write an aggregate assessment result. Desktop window state is independent of learner progress. The timer display subscribes only to the active timer, not the entire desktop tree.

Current reader modules are `features/reviewers/ReviewerReader`, `SelfChecks`, `loadSelfChecks` and revision-keyed `session.ts`. `ui/Markdown` renders validated tokens from `content/markdown.ts` as Preact nodes, never authored HTML. Media/source components share URL/path rules with author validation. The reviewer and study views share a lazy Markdown/control chunk outside the shell. `engine/answers.ts` owns exact response evaluation/normalization and `features/study/questions/QuestionFields` owns native answer controls; both are reused by graded assessments. Generated reviewer resource metadata indexes referenced bank IDs, and only explicit Open self-checks fetches them.

The App owns a bounded memory cache for 20 recent reviewer self-check states. Position, pixel offset and explicit read mark are stored separately through the shared progress port, keyed by reviewer ID/revision. New content revisions start a new reading record; earlier records are retained. No reviewer action creates a graded attempt.

Routes proposed as hash URLs so basic static hosting needs no rewrite rules: `/#/` chooser, `/#/year/1`, `/#/year/1/subject/<id>`, `/#/reviewer/<id>`, `/#/attempt/<uuid>`, `/#/results/<uuid>`. Validate IDs and subject/year compatibility; unknown routes show recovery links. URL state identifies content/attempt only, never contains responses, tokens or window geometry. A direct route without a selected year asks for year first and restores the requested destination after validation. A direct attempt URL requires an owned local/remote record; it never creates an attempt. Hash changes and browser history cannot bypass engine transition guards.

The desktop has no separate app header. App owns the appearance state and persistent save/recovery disclosure; Desktop supplies its windows and Start profile pane. Shared `ui/Taskbar` provides theme controls and the clock both in the desktop and while private progress initialization is blocked. Recovery retains a year-chooser link before windows can open. The wallpaper wordmark is decorative. Start's Guest profile explains local progress; accounts stay deferred. Moving these controls must not remount the App-owned study coordinator or reset an attempt.

`desktop/geometry.ts` clamps movement inside the stage above the taskbar, with 8px margins and 480×410px minimums reduced only when the available area is smaller. Manual bounds use validated relative coordinates in the current workspace's window state; localStorage still stores snap/maximize only. `ui/useWindowGeometry` reads bounds once at pointer start, holds samples in refs, and schedules at most one DOM update per animation frame. Moves preview with a transform. Only release commits relative bounds to the window reducer. Escape, cancellation, lost capture, viewport resize and unmount cancel pending frames and discard incomplete gestures. Maximize restores its previous manual layout; a snap action still clears it. The window has no Move button, Position strip, or resize marker. No study record or timer transition is part of a layout action. Real-browser frame timing/paint cost remains unmeasured.

Current canonical file routes carry explicit year context: `/#/year/1/reviewer/<id>`, `/#/year/1/assessment/<id>` and `/#/year/1/practice/<id>`. Yearless file aliases show the chooser and then canonicalize after selection. Collection folders append `/reviewers`, `/assessments` or `/practice` to the subject route; `/year/1/guide` and `/year/1/continue` open library utilities. Owned saved-session/result routes use `/#/year/<year>/attempt/<uuid>` and verify the locally loaded owner record and its year before rendering. Unknown IDs show recovery and never create attempts. These routes render saved snapshots even if library metadata is unavailable; new sessions still use validated content-file routes. Desktop launches and external bookmarks select the workspace entry URL. The window handles ordinary internal navigation locally, including retakes and saved sessions from another year. Back inside a material returns to the originating view. Modified links and browser Back retain native behavior. Reload returns to the entry URL.

## Engine details

At start, validate the definition and candidate banks, resolve settings/count/filters, generate a seed using Web Crypto, sample without replacement and snapshot selected questions, sources, order and algorithm versions. The implemented ordering version is `fnv1a-mulberry32-fisher-yates-v1`: FNV-1a hashes UTF-16 code units with signed 32-bit multiplication, Mulberry32 advances modulo 2^32, and Fisher–Yates swaps from the last index downward. Regression tests pin a known sequence. Independent seed suffixes `/questions` and `/choices/<questionId>` keep choice order independent of question order. It is for repeatability, not cryptography. Preserve actual orders as well as the seed. Authored assessment order remains untouched unless its setting requests shuffle. Generated practice uses the additional `/sample` seed suffix to shuffle canonical eligible IDs and take the exact requested count before shared question ordering. Canonical IDs use ASCII/code-point comparison, independent of locale or bank traversal order.

Apply edits through guarded transitions. Forward-only Next commits the current response and advances only after durable local save. Submit commits all remaining blanks and the final result in one transaction. Save failure blocks commit/submission completion until Retry succeeds or the learner explicitly acknowledges memory-only recovery mode. In-memory mode preserves the same transition guards but cannot promise reload recovery. An already submitted attempt rejects edits. Configuration is frozen once started.

The step-5 coordinator in `features/study/session.ts` owns optimistic answer drafts and durable records, with the pure engine retaining scoring/transition authority. `AttemptV1` wraps frozen selected questions/sources/settings, actual question and choice order, bank/definition revisions, seed and engine/selection versions. Navigation/commit/submit/abandon await pending drafts and the candidate revision transaction before publishing their new state. Failed transactions keep the previous position/result, preserve drafts, and expose Retry/export or acknowledged temporary use. Only temporary mode skips durable writes; it never overwrites existing disk records.

Retakes create independent UUID records and preserve submitted/abandoned history. Continue studying links to owned snapshots. Recovery JSON uses `cramos-recovery` storage version 1; imports strictly parse JSON, validate all records and owner, then merge atomically without replacing different copies. Version-1 `cramos-visit-export` files migrate by wrapping the unchanged engine snapshot, preserving order, answers, locks and grades. Unknown versions or engine versions are retained for export and blocked from resume.

The elapsed display subscribes locally at one second and cleans up on unmount. Clock authority is timestamp-derived: add the maximum of zero, wall-clock delta and monotonic delta at each observation, so background/suspended time is included and elapsed time never decreases. Negative deltas or disagreement over 30 seconds permanently mark timing uncertain; clock jumps can affect duration, so timing remains informational. Minimized/closed windows have no running timer interval; the next sample includes the absence. Clock sampling does not emit session-store updates or rerender the desktop, and anomalies never submit the assessment.

Elapsed time is based on attempt start/end UTC timestamps, with a monotonic anchor for the current foreground session and a nondecreasing persisted elapsed value. On resume, reconcile wall time with stored values; flag clock regression/large clock jumps as uncertain. Do not add one second to domain state on each interval tick. Minimize, close, tab suspension and network loss do not pause or submit. The time is informational and can be manipulated on a client device.

Practice setup is part of `StudyWindow`, using `PracticeSetup`, `StudyOptions` and the shared runner/results/save coordinator. Opening a practice setup loads and validates every referenced same-subject bank via `loadBanks`/`loadPractice`; assessment banks still load on Start, and reviewer banks on Open self-checks. Practice candidates may not silently lose invalid entries before filtering. The full setup pool unmounts when the session starts or window closes. Authored and learner filters intersect; selected tags all match, and empty groups impose no restriction. Sampling deduplicates identical candidates and rejects conflicting duplicate IDs. No generated session repeats a question or silently fills a count by repetition/truncation.

The initial count may suggest min(default, eligible) within the authored minimum. Later filter changes retain the explicit/current count; too many matches require an explicit smaller-count choice or edited filters. Below-minimum/zero pools block Start. Retakes use a new UUID/seed and preserve old results, with saved count/filters as setup presets. Unavailable presets block Start until explicitly cleared. Both modes share one active-session guard, transactional forward commits/submission, elapsed timer and post-submit reveal. Saved routes and resume/retake links use the recorded kind, including removed-content resume. Abandoned history opens a snapshot status, never fetches a missing definition just to display it, and never reveals graded answer feedback.

## Persistence, sync and account boundary

User decision: keep local-only operation for now. The following account/remote contracts are future design constraints, not implemented services or approved provider choices. Sign-in and retention policy must be revisited with the user before implementation. Current account controls have been replaced with Local progress information, and manual recovery export/import is the supported transfer path.

Implemented guest storage: IndexedDB database `cramos-progress`, version 1, stores `attempts`, `reading`, `quarantine` with compound owner keys and owner indexes. Initial schema creation is transactional; an older app rejects newer database versions. The first durable format has no earlier database shape to reinterpret. Saved records undergo structural and semantic validation; inconsistent result snapshots are quarantined rather than rescored. Quarantine copies and removal from the active store share a transaction and compare the original again, so failed/colliding migration cannot delete a newer copy. Reset affects only the selected isolated record.

Writes use expected record revisions; immutable snapshots/locked responses and submitted records cannot be replaced. A readwrite transaction also checks the owner active set, preventing two tabs from independently persisting new active sessions. A stale tab preserves its draft and stops automatic writes; the user can export, reload the newer copy or explicitly continue temporarily. Reads, saves, imports and recovery deletion require the owner key; this local boundary is not future server authentication. No cloud request or guest upload is made.

Text drafts debounce 250 ms; other answer/flag changes queue immediately, and blur flushes pending work. Reviewer position uses trailing scroll sampling plus a 200 ms write debounce. Lifecycle checkpoints flush elapsed/uncertainty; a new visit resets the monotonic anchor and adds nonnegative wall time since the saved sample. Backward wall time marks timing uncertain. Pending browser-close writes are best-effort; Saved is never shown before transaction completion. No automatic submit occurs.

History records are retained in IndexedDB, and the current coordinator hydrates the owner history for navigation. Large-history lazy paging and real-device heap checks remain release-performance work; no bounded-history-memory claim is made. Content documents retain their separate two-file LRU.

IndexedDB holds private attempt snapshots/read progress and isolated recovery copies; remote retry queues remain step 7, while localStorage holds small device preferences only. Appearance uses `cramos-theme` (`light` or `dark`) independently of owner namespaces and cloud sync. Default to light, restore the preference before paint when possible, and guard storage reads/writes so appearance still switches when storage is blocked. Share one theme state across chooser and desktop; theme changes do not remount the engine. Each progress repository read/write requires ownerKey. Authenticated users and guests never share a default namespace. Store writes transactionally, expose pending/saved/failed states, and retain recoverable data on quota/corruption/migration failure.

Remote service minimum contract: verified authenticated identity; per-owner authorization on every operation; idempotent UUID-based record creation; conditional writes with `expectedRevision`; list/delta reads; transactional ownership of the single active attempt. Browser-supplied owner IDs are not authorization. Client receives no database service/admin keys. Do not sync raw identity credentials through progress records. Sign-out detaches the account namespace and stops sync without deleting guest progress.

On sign-in, ask whether to copy guest history into the account namespace; never silently upload guest work. Use original attempt UUIDs to deduplicate imports. If guest and account each have an active attempt, show both and require choosing which stays active; preserve the other as an explicitly abandoned/conflict copy. This in-product choice is a planned behavior, not a permission request for this planning task.

Use optimistic record revisions. A remote mismatch enters a visible conflict state, preserves both copies and stops automatic overwrite. Do not field-merge answers, rewind a committed prefix or overwrite submitted results with active data. If compatible prefix/immutable data cannot be established, offer a read-only/export copy and an explicit choice of which attempt to continue, preserving the other. Remote transactions enforce one canonical active attempt. If two devices start offline, both remain local until sync; sync pauses for conflict resolution. The UI must describe that temporary offline divergence instead of promising impossible global exclusivity without a connection.

Connection loss saves locally and marks Pending sync; it does not imply that unvisited content is available offline. Full offline content caching/PWA is future scope. Provider, session persistence method, retention and account-removal flow require decisions before production sign-in ships. Account data stays private; no public progress endpoints or leaderboards.

## Loading and performance

Build a lightweight manifest with subject/year/title/type metadata and versioned content URLs. Copy validated authored content into immutable hashed bundles at build time. Fetch reviewer/bank data only when opened, not every year's banks at entry. Publishing manifest and bundles is atomic; use normal HTTP caching and bounded in-memory caching. Abort stale fetches; prevent late responses from reopening closed windows. Keep only active subject banks in memory where feasible; immutable snapshots remain in IndexedDB. Never mount minimized heavy readers unnecessarily.

Implemented loader behavior: the manifest has subject metadata and tagged resource descriptors; files are fetched only when opened. Precompiled validators are code-split by document type, and jsonc-parser loads on demand for strict duplicate-key checks. The Ajv compiler and author Markdown validator are not imported by the shell. Successful document LRU holds at most two files; aborted/failed responses are not cached. Closed/minimized windows unmount subscriptions and abort pending work. Layout persistence stores only validated left/center/right and maximize choices, so arbitrary off-screen pixel coordinates cannot be restored. No heap-growth or real-device responsiveness claim is made from unit/DOM tests.

Budgets below are release targets. `npm run check:release` enforces gzip sizes; device and browser targets still require measured acceptance. See [RELEASE_CHECKS](RELEASE_CHECKS.md) for accounting and current results.

| Measure | Target / method |
| --- | --- |
| Initial shell JS | ≤80 KiB gzip; optional auth SDK and study engine deferred |
| Added study engine JS | ≤50 KiB gzip; audit bundle report |
| Initial CSS | ≤35 KiB gzip; system fonts and zero wallpaper network bytes |
| Large-content test | 1,000 questions in one subject; no whole-site bank fetch; largest bank parse/select task target <50ms, chunk work if exceeded |
| Perceived load | LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 on declared hardware/network; targets, not promises |
| Repeated open/close | Ten cycles release window listeners/timers; retained heap after GC does not trend upward; log before/after on the same test machine |

Measure at 1280×800 and 1440×900 when tools permit, on an agreed ordinary laptop and a CPU/network-throttled browser. Record hardware/browser/content size. “Any device” is a performance intention, not a guarantee; phone/tablet layout remains future scope. Avoid continuous animations, heavy OS emulation frameworks and virtualization until measurements justify them. Introducing a large animation/UI package needs an explicit bundle-cost rationale.

Startup accounting includes the shell plus boot-time parser/catalogue/conditional progress validators and their static imports. Every remaining deferred chunk counts toward the added-study budget, including reviewer/recovery code. Core engine/store rules currently share the shell; study views remain lazy. `measure:selection` exercises strict bank loading and sampling with synthetic data in Node. Large-bank semantic checks yield every 50 candidates and recheck aborts; strict parsing/schema checks still require browser task profiling. A Node elapsed total or event-loop delay does not establish a browser task, Web Vitals or heap budget.

## Contributor recipes

1. **Add subject:** create `content/subjects/<id>.json` with year membership and topics; validate global IDs. Library derives folders from metadata; no desktop component edit needed.
2. **Add reviewer:** create a same-subject reviewer with ordered sections/blocks; cite sources and reference existing self-check IDs; preview headings, links and reading width.
3. **Add questions:** extend or add a bank, increment revision, use stable choice IDs and exact keys, include rationale/difficulty/source; validate and independently verify answers.
4. **Create a set:** add an assessment with fixed IDs or practice definition with bank/filter/count rules; explicitly author every setting; preview empty pool and exam-mode behavior.
5. **Add a question type:** first extend DATA_FORMAT and schema union; define exact scoring/response/completeness semantics; update engine, renderer dispatch, accessibility labels, snapshots/migrations and fixtures; add meaningful scoring/navigation tests before enabling it. No view-only ad hoc types.

## Implementation sequence and decisions

Follow the detailed [implementation plan](IMPLEMENTATION_PLAN.md) as the active sequence:

1. App and authored-content foundation (complete locally).
2. Desktop, manifest-driven library, routes and window lifecycle.
3. Reviewer and safe content rendering.
4. Shared study engine and fixed assessments with all four question types.
5. Private attempt schema and guest persistence, completing the durable guest study slice.
6. Generated practice exam setup using the shared engine.
7. Optional accounts and sync after provider/privacy decisions.
8. Authorized real content, accessibility/performance checks and release preparation.

The complete MVP still requires every applicable requirement; successful initialization alone is not product completion. Phone/tablet layouts and offline content caching remain future work.

Key decisions: one shared engine; source JSON separate from progress; no mandatory account; no secret-answer or secure-exam claims; elapsed timer only; static deployment plus private sync service; original assets; a thin desktop metaphor that never obstructs studying.

## Commands and verification status

Available now: `npm ci`, `npm run dev`, `npm run check`, `npm run build` and `npm run preview`. See [CONTRIBUTING](../CONTRIBUTING.md) for individual commands and Windows `npm.cmd` use. `npm run check` runs planning/link checks, typecheck, the schema/semantic validator and the current content tests. The planning checker still validates document paths, the five JSON fixture relationships and mockup script syntax; it does not replace the content validator or browser checks. The existing static mockup can still be opened directly.

No lint/browser-test script exists yet. CI is configured for dependency install, aggregate checks and the production release gate, but is not claimed to have run on GitHub. Full keyboard, screen-reader and performance acceptance remains for the corresponding feature/release steps. Browser visual verification was blocked by unavailable browser integration/unsupported Windows URL enforcement; HTTP smoke checks and bundle sizes alone do not establish visual correctness or responsiveness.
