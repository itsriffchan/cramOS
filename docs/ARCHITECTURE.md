# CramOS architecture

Status: proposed architecture, not initialized application code. Read [requirements](REQUIREMENTS.md), [design](DESIGN.md) and the authoritative [data contract](DATA_FORMAT.md). Current files are the six planning documents, a static HTML mockup and a planning consistency checker. `src/`, `content/`, `schemas/`, `package.json` and production services do not exist yet.

## Technology recommendation

Use **Preact + TypeScript + Vite**, plain CSS tokens and a small URL-state router. Preact prioritizes a small runtime and efficient rendering in its [project goals](https://preactjs.com/about/project-goals/). Vite supports a Preact/TypeScript template and a static production build in its [official guide](https://vite.dev/guide/). These are reasons for this recommendation, not evidence that CramOS already meets its performance targets.

The desktop is an interactive application with shared window, attempt and navigation state. A small application shell suits that workload. Astro's [islands model](https://docs.astro.build/en/concepts/islands/) is attractive for mostly static pages, but this product would hydrate most of its desktop; introducing another rendering layer has limited benefit here. Avoid choosing a framework based on universal “fastest” claims. Measure representative content, device and network conditions.

Use static hosting/CDN for versioned content and compiled assets; provider and domain remain undecided. Optional accounts require a managed identity service and private progress API/store with per-user authorization. Keep that behind adapters so the guest experience has no network dependency beyond loading content. No bespoke application server is required for content browsing; account sync is a real service, not localStorage pretending to be a server. Provider selection and privacy policy are launch prerequisites, not reasons to invent credentials or deploy infrastructure during planning.

Recommended tooling for implementation: npm with committed lockfile; current compatible Node LTS pinned at initialization; JSON Schema validator supporting Draft 2020-12; Vitest for pure engine tests and Playwright for the critical browser flows. No package versions or working application commands are claimed before initialization.

## Proposed repository map

Only the docs, root guidance, mockup and planning checker paths below exist now. The rest is the target layout, not a promise of generated files.

```text
CramOS/
├── index.html                       # Future Vite entry
├── package.json / package-lock.json  # Future toolchain and verified scripts
├── src/
│   ├── main.tsx                     # Mount app, global error boundary
│   ├── app/
│   │   ├── App.tsx                  # Year chooser and desktop composition
│   │   ├── routes.ts                # URL parse/serialize and route guards
│   │   └── bootstrap.ts             # Content manifest, stores, adapter injection
│   ├── features/
│   │   ├── desktop/                 # Chooser, shortcuts, taskbar, Start launcher
│   │   │   ├── Desktop.tsx
│   │   │   ├── Explorer.tsx         # Hierarchy/search/sort, not content parsing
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
├── schemas/                        # Six planned schemas in DATA_FORMAT.md
├── scripts/                        # Future validate-content/build-content scripts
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

Routes proposed as hash URLs so basic static hosting needs no rewrite rules: `/#/` chooser, `/#/year/1`, `/#/year/1/subject/<id>`, `/#/reviewer/<id>`, `/#/attempt/<uuid>`, `/#/results/<uuid>`. Validate IDs and subject/year compatibility; unknown routes show recovery links. URL state identifies content/attempt only, never contains responses, tokens or window geometry. A direct route without a selected year asks for year first and restores the requested destination after validation. A direct attempt URL requires an owned local/remote record; it never creates an attempt. Hash changes and browser history cannot bypass engine transition guards.

## Engine details

At start, validate the definition and candidate banks, resolve settings/count/filters, generate a seed using Web Crypto, sample without replacement and snapshot selected questions, sources, order and algorithm versions. Proposed deterministic algorithm: xmur3 seed hashing + mulberry32 PRNG + Fisher–Yates; specify/test bitwise behavior at implementation. Use sorted candidate IDs before sampling so file traversal order does not affect results. It is for repeatability, not cryptography. Persist actual orders as well as the seed. Authored assessment order remains untouched unless its setting requests shuffle.

Apply edits through guarded transitions. Forward-only Next commits the current response and advances only after durable local save. Submit commits all remaining blanks and the final result in one transaction. Save failure blocks commit/submission completion until Retry succeeds or the learner explicitly acknowledges memory-only recovery mode. In-memory mode preserves the same transition guards but cannot promise reload recovery. An already submitted attempt rejects edits. Configuration is frozen once started.

Elapsed time is based on attempt start/end UTC timestamps, with a monotonic anchor for the current foreground session and a nondecreasing persisted elapsed value. On resume, reconcile wall time with stored values; flag clock regression/large clock jumps as uncertain. Do not add one second to domain state on each interval tick. Minimize, close, tab suspension and network loss do not pause or submit. The time is informational and can be manipulated on a client device.

## Persistence, sync and account boundary

IndexedDB holds private attempt snapshots/read progress and a retry queue; localStorage holds small device preferences only. Appearance uses `cramos-theme` (`light` or `dark`) independently of owner namespaces and cloud sync. Default to light, restore the preference before paint when possible, and guard storage reads/writes so appearance still switches when storage is blocked. Share one theme state across chooser and desktop; theme changes do not remount the engine. Each progress repository read/write requires ownerKey. Authenticated users and guests never share a default namespace. Store writes transactionally, expose pending/saved/failed states, and retain recoverable data on quota/corruption/migration failure.

Remote service minimum contract: verified authenticated identity; per-owner authorization on every operation; idempotent UUID-based record creation; conditional writes with `expectedRevision`; list/delta reads; transactional ownership of the single active attempt. Browser-supplied owner IDs are not authorization. Client receives no database service/admin keys. Do not sync raw identity credentials through progress records. Sign-out detaches the account namespace and stops sync without deleting guest progress.

On sign-in, ask whether to copy guest history into the account namespace; never silently upload guest work. Use original attempt UUIDs to deduplicate imports. If guest and account each have an active attempt, show both and require choosing which stays active; preserve the other as an explicitly abandoned/conflict copy. This in-product choice is a planned behavior, not a permission request for this planning task.

Use optimistic record revisions. A remote mismatch enters a visible conflict state, preserves both copies and stops automatic overwrite. Do not field-merge answers, rewind a committed prefix or overwrite submitted results with active data. If compatible prefix/immutable data cannot be established, offer a read-only/export copy and an explicit choice of which attempt to continue, preserving the other. Remote transactions enforce one canonical active attempt. If two devices start offline, both remain local until sync; sync pauses for conflict resolution. The UI must describe that temporary offline divergence instead of promising impossible global exclusivity without a connection.

Connection loss saves locally and marks Pending sync; it does not imply that unvisited content is available offline. Full offline content caching/PWA is future scope. Provider, session persistence method, retention and account-removal flow require decisions before production sign-in ships. Account data stays private; no public progress endpoints or leaderboards.

## Loading and performance

Build a lightweight manifest with subject/year/title/type metadata and versioned content URLs. Copy validated authored content into immutable hashed bundles at build time. Fetch reviewer/bank data only when opened, not every year's banks at entry. Publishing manifest and bundles is atomic; use normal HTTP caching and bounded in-memory caching. Abort stale fetches; prevent late responses from reopening closed windows. Keep only active subject banks in memory where feasible; immutable snapshots remain in IndexedDB. Never mount minimized heavy readers unnecessarily.

Proposed budgets, to be validated after implementation:

| Measure | Target / method |
| --- | --- |
| Initial shell JS | ≤80 KiB gzip; optional auth SDK and study engine deferred |
| Added study engine JS | ≤50 KiB gzip; audit bundle report |
| Initial CSS | ≤35 KiB gzip; system fonts and zero wallpaper network bytes |
| Large-content test | 1,000 questions in one subject; no whole-site bank fetch; largest bank parse/select task target <50ms, chunk work if exceeded |
| Perceived load | LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 on declared hardware/network; targets, not promises |
| Repeated open/close | Ten cycles release window listeners/timers; retained heap after GC does not trend upward; log before/after on the same test machine |

Measure at 1280×800 and 1440×900 when tools permit, on an agreed ordinary laptop and a CPU/network-throttled browser. Record hardware/browser/content size. “Any device” is a performance intention, not a guarantee; phone/tablet layout remains future scope. Avoid continuous animations, heavy OS emulation frameworks and virtualization until measurements justify them. Introducing a large animation/UI package needs an explicit bundle-cost rationale.

## Contributor recipes

1. **Add subject:** create `content/subjects/<id>.json` with year membership and topics; validate global IDs. Library derives folders from metadata; no desktop component edit needed.
2. **Add reviewer:** create a same-subject reviewer with ordered sections/blocks; cite sources and reference existing self-check IDs; preview headings, links and reading width.
3. **Add questions:** extend or add a bank, increment revision, use stable choice IDs and exact keys, include rationale/difficulty/source; validate and independently verify answers.
4. **Create a set:** add an assessment with fixed IDs or practice definition with bank/filter/count rules; explicitly author every setting; preview empty pool and exam-mode behavior.
5. **Add a question type:** first extend DATA_FORMAT and schema union; define exact scoring/response/completeness semantics; update engine, renderer dispatch, accessibility labels, snapshots/migrations and fixtures; add meaningful scoring/navigation tests before enabling it. No view-only ad hoc types.

## Implementation sequence and decisions

1. Review planning defaults and static mockup. Confirm subject list and account/hosting constraints; mobile stays future.
2. Initialize Preact/TypeScript/Vite; pin versions, lockfile and runtime; implement schemas/validator with the five fixture documents. Verify and document actual commands.
3. First vertical slice from requirements: year chooser → explorer → sample reviewer → single-choice assessment → results, with guest save/resume and keyboard controls.
4. Complete all four types, generated selection, forward-only guards, immutable snapshots, elapsed timing and recovery states. Measure bundle and interaction budgets.
5. Select account service and implement optional sign-in/sync, namespace isolation, import and conflict handling. Verify with two devices/accounts and simulated disconnection.
6. Add authorized real content, complete accessibility/content review and release checks. Only then call the MVP ready. Future work: responsive phone/tablet layout and offline content availability.

Key decisions: one shared engine; source JSON separate from progress; no mandatory account; no secret-answer or secure-exam claims; elapsed timer only; static deployment plus private sync service; original assets; a thin desktop metaphor that never obstructs studying.

## Commands and verification status

Available now: open `mockup/index.html` directly in a desktop browser, and run `node tools/check-planning.cjs` with Node. The checker validates Markdown paths, the five JSON fixture relationships and selected contract invariants, plus inline script syntax. It is not the future schema validator, browser UI test, accessibility audit or app build.

Application setup/dev/typecheck/lint/content-validation/test/build/preview scripts are **pending** because there is no package manifest. Do not run invented `npm run` commands or claim a production build passed. Future initialization must supply verified scripts and replace pending status in both root guides. Browser visual verification of this planning mockup was blocked by unavailable browser integration/unsupported Windows URL enforcement; it must be done before claiming visual approval.
