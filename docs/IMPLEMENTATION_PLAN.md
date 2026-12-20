# CramOS implementation plan

Start: 11 December 2026. Product authority: [requirements](REQUIREMENTS.md), [design](DESIGN.md), [data format](DATA_FORMAT.md), [architecture](ARCHITECTURE.md). Keep the approved [mockup](../mockup/index.html) as a visual reference throughout implementation.

## Delivery rules

Implement in the order below; finish and check each step before starting the next. Keep each commit focused on one feature or coherent fix, including its related docs and checks. This plan does not authorize publishing, provisioning accounts or choosing real subjects. Use the clearly labeled sample subject until real content is supplied. Phone/tablet layout and offline content caching remain future work.

## 1. Application and authored-content foundation

Status: complete locally, 11 December 2026. Foundation verification is recorded below; current implementation work is recorded in step 6.

- Initialize Preact, strict TypeScript and Vite, pinned dependencies/lockfile, Node runtime pin and ignored generated files.
- Add a small runnable entry screen with light/dark appearance, preserving the standalone mockup. Full desktop migration is step 2.
- Materialize the five data-contract examples into authored JSON files. Add the five authored-content schemas (including shared definitions), structural and semantic validation, and diagnostics containing file, JSON pointer and fix.
- Detect duplicate JSON keys/IDs, broken references, invalid answer IDs, normalized duplicate blank keys, unsafe Markdown/media paths and incompatible settings.
- Generate a lightweight manifest and content-addressed files only after validation. Do not import question banks into the application shell.
- Provide reproducible dev, typecheck, content validation, test and build commands; update contributor/agent guidance and add CI.

Done when: clean dependency install, planning checks, typecheck, valid/invalid content tests and production build pass; sample JSON matches the documentation; a local HTTP smoke check serves the app and generated content. Browser visual/accessibility/performance claims require actual browser checks and are not implied by a successful build.

Private attempt storage/schema and runtime remote-content validation belong to their corresponding later steps, not to the authored-content CLI delivered here.

Verified: clean `npm ci`; `npm run check` (planning/link checks, strict typecheck, five-document validation, 18 passing tests); `npm run build`; both dev and production-preview HTTP smoke checks serving the entry, manifest and all five resources. Initial production output: 16.48 kB JavaScript / 6.91 kB gzip, and 4.29 kB CSS / 1.59 kB gzip. These are foundation-only sizes, not complete-product performance results. CI is configured but has not run on GitHub for this change. Browser-rendered visual, keyboard and screen-reader checks were not performed; no accessibility conformance claim is made.

## 2. Desktop, library and navigation

Current UI revision: the selected-year desktop opens Reviewers, Assessments and Practice as distinct views of one study window. Each app offers subject selection followed by materials. The year route now shows the desktop without opening Explorer. Legacy subject/collection URLs remain valid. This local revision still needs native-browser visual and accessibility acceptance; earlier Step 2 delivery notes below record the original folder implementation.

[Reviewer library redesign](REVIEWER_LIBRARY_PLAN.md): the oak cabinet and tabletop computer share a one-page library room beneath the window title bar. The computer opens a green OPAC terminal with spine-based search. Query matches are highlighted in place, and larger collections use shelf pages. Off-term grouping depends on curriculum term assignments and an active-term rule. Native-browser acceptance remains open.

Status: implementation and automated checks complete locally; browser visual/layout/zoom and screen-reader acceptance pending because the browser connection is unavailable. The reviewer extension is recorded in step 3.

Migrate the approved year chooser, original wallpaper/icons, taskbar, Start launcher and explorer into cohesive Preact components. Add guarded hash routes, manifest-driven year/subject folders, scoped search/sorting, breadcrumbs, empty/loading/error states and bounded window lifecycle. Share theme state; no essential drag requirement. Lazy-load subject content. Verify keyboard focus restoration, theme persistence, Back/deep links, zero matching subjects and repeated open/close behavior. Covers CR-001, CR-002, CR-014, CR-016.

Done when: each year opens its own library and content routes resolve using the generated manifest; the real UI matches the mockup in both themes at desktop sizes and remains operable with keyboard/zoom. Add remote-content structural validation before exposing fetched JSON as trusted data.

Delivered: original wallpaper/icons and year cards, year/subject/collection hash routes with yearless file-link recovery, explorer/search/clear/sorts/breadcrumbs, Start/taskbar, keyboard snap/minimize/maximize/close/restore, bounded relative layout preferences and last-visited/recent metadata. Successful document cache is limited to two files; closing/minimizing unmounts its view and aborts pending loads. Only the requested document is fetched; bank content is not fetched to browse folders or file overviews. Generated standalone validators handle manifest/document structures without shipping the Ajv compiler.

Step 2 delivered reviewer section-heading overviews and assessment/practice metadata. Step 3 replaces the reviewer overview with the reader. No assessment attempts or results are created. Preferences (`cramos-last-year`, `cramos-sort`, `cramos-windows`, `cramos-recent`) are device-only and failure-tolerant, separate from future study progress.

Verified: `npm run check` (strict typecheck, content/planning checks and 38 tests), `npm run build`, and HTTP smoke checks of the dev server plus the production preview under `/cramos/`. Both served valid manifests and lazily loaded reviewer/assessment/practice documents without fetching a bank. Production entry JavaScript is 44.80 kB / 16.22 kB gzip; CSS is 17.89 kB / 4.73 kB gzip; validators and the JSON parser are separate on-demand chunks. Automated DOM checks do not establish native modal behavior, layout, screen-reader conformance or heap stability. Browser visual acceptance remains an explicit outstanding check, not a passed requirement. No commit, push or deployment was performed for this step.

## 3. Reviewer experience

Status: implementation, automated checks and local HTTP verification complete. Browser visual/zoom/screen-reader acceptance remains pending because the browser connection is unavailable. The assessment extension is recorded in step 4.

Implement sanitized restricted Markdown, ordered sections, summaries/examples, structured accessible media, section navigation and self-checks. Reuse question renderers when available without writing graded attempts. Add explicit read completion through the persistence port introduced in step 5; until then do not claim durable read progress. Verify safe links, heading hierarchy, source attribution and reveal/reset behavior. Covers CR-003 and part of CR-012.

Delivered: code-split reviewer, safe token-to-Preact Markdown, section-navigation focus/scroll and observer cleanup, examples/summaries, cited original SVG, accessible image failure fallback and HTTPS source links. Optional self-checks use shared native fields and pure response evaluation for all four types. Reveal is on request, locks the current response, and Reset unlocks only that check. Invalid references/keys and bank-load errors do not block reading; failed loads offer Retry. No aggregate score, timed session or attempt record is created.

Temporary reader state lives in an App-owned memory store keyed by reviewer ID/revision, bounded to 20 recent reviewer states. It survives close/minimize/year navigation within a visit; reloads and newer content revisions start fresh. Read marks are explicit and labeled temporary. Durable read completion and storage failure/recovery behavior still require the step-5 progress port. The shared `answers.ts` and `QuestionFields` are the minimum self-check primitives needed now; step 4 must reuse them.

Verified: `npm run check` (55 passing tests plus planning/content validation and strict typecheck), `npm run build`, and HTTP smoke checks on the dev server and production preview under `/cramos/`. Both served revision-2 reviewer data, the original image with its image MIME type, valid Markdown, the bank index and all four self-checks; the bank was fetched only on explicit self-check loading. Tests cover safe rendering/URLs/media, exact answers/normalization, all four native controls, reveal/reset/hide focus, section-observer cleanup, visit-state boundaries, invalid content and retry. Production entry JavaScript is 46.09 kB / 16.81 kB gzip; the lazy reader/Markdown chunk is 72.46 kB / 22.35 kB gzip; CSS is 22.80 kB / 5.73 kB gzip. These are bundle sizes, not real-device performance results. DOM tests do not establish visual layout, screen-reader conformance or native browser behavior. No commit/push/deployment was performed for this step.

## 4. Shared study engine and assessment flow

Status: implementation, automated checks and local HTTP verification complete. Browser visual/zoom/screen-reader/native modal acceptance remains pending because the browser connection is unavailable. The durable extension is recorded in step 5.

Implement pure scoring, completeness, deterministic selection/order, elapsed timing and guarded state transitions. Support single choice, multiple choice, fill blanks and dropdowns. Build fixed assessments, setup summaries, free navigation, flags, forward-only confirmations, unanswered submission and results/missed review. Keep answers/explanations hidden until submission. Add meaningful scoring, shuffle, clock-anomaly and transition tests. Covers CR-004–008.

Done when: the sample assessment can be completed and reviewed with exact scoring for every type; committed responses cannot be edited through any UI/URL transition. No durable-resume claim until step 5.

Delivered: full fixed-list resolution on explicit Start using a generated same-subject bank index; pure exact weighted scoring, deterministic order, timestamp-derived elapsed timing and frozen guarded transitions. Setup includes optional/required exam mode and explicit visit-only acknowledgement. The runner supports four native question types, free navigation, flags, confirmed forward commits and early submission with an incomplete count. Submitted results are immutable, with learner/correct answers, explanations, sources and all/missed/flagged filters. Retakes start a new session and seed. Invalid/missing questions block Start; request failures offer retry and close aborts pending startup.

The App-owned visit store enforces one active session across years and retains the latest session for up to 20 definitions. Close/minimize/year navigation preserve the snapshot and locks, while canonical file URLs cannot rewind it. Continue studying resumes the active session. Elapsed includes time away, has no pause/countdown/expiration, flags clock anomalies and updates only the timer. Snapshot downloads are JSON records with no importer; reload clears the store. Durable transactions, migration, autosave/reload recovery and the final private schema remain step 5. Generated practice stays deferred to step 6.

Verified: `npm run check` (72 passing tests plus strict typecheck, planning checks and five-document validation), `npm run build`, dev HTTP checks and production HTTP checks under `/cramos/`. The built entry's relative assets, all five content files, assessment bank index and all 11 JavaScript chunks resolved correctly. Engine/DOM coverage includes all four scores, weighted/unrounded thresholds, seeded order, frozen snapshots/results, missing/invalid content, free navigation and flags, forward-only cancel/commit, actual browser-history Back events in JSDOM, window/year resume, one-active-session/abandon, failed/aborted startup, retakes, timer cleanup and JSON snapshot download. Production entry JavaScript is 55.85 kB / 19.87 kB gzip; lazy study view is 12.78 kB / 4.62 kB gzip; shared lazy Markdown/fields chunk is 63.12 kB / 19.41 kB gzip; CSS is 24.68 kB / 6.16 kB gzip. The visit store/reducer is in the shell; views and Markdown remain lazy. These are bundle sizes, not device performance results. Native dialog tests use a minimal JSDOM shim, not browser modal conformance. No commit/push/deployment was performed for this step.

## 5. Guest persistence and first complete study slice

Status: implementation, automated checks and local HTTP verification complete. Browser visual, native dialog, screen-reader and real-browser IndexedDB acceptance remain pending because the browser connection is unavailable. The generated-practice extension is recorded in step 6.

Finalize `AttemptV1` and `schemas/attempt.schema.json`. Add IndexedDB repositories/migrations, immutable snapshots, autosave, one-active-attempt rules, reviewer read position and storage failure/recovery/export UI. Preserve sequence, choice order, flags, locked prefix and elapsed time across reload/Back/close. Verify corruption/quota failure, submit atomicity and content revision changes. Covers CR-009 and completes the guest slice from requirements.

Done when: chooser → subject → reviewer/assessment → saved resume → submitted result works across reload without changing grades or navigation rules.

Delivered: executable AttemptV1 schema and semantic guards, owner-scoped IndexedDB version-1 initialization, transaction-completion save states, debounced draft autosave, guarded critical saves, revision conflict rejection, one active attempt per owner, immutable history/snapshots, durable reading position/read marks and confirmed read reset. Owned saved routes reopen snapshots independently of current definitions. Reload restores question/choice order, responses, flags, locked prefix and elapsed time; lifecycle checkpoints preserve timing uncertainty.

Recovery includes Retry, explicitly acknowledged temporary use, JSON export/import, legacy visit-export migration, corrupt/future record quarantine and per-record reset. Failed moves retain the original; conflicting imports never overwrite another copy. Retakes preserve earlier results. Forced browser termination before Saved can lose pending writes; cloud sync and offline content caching remain later scope. Current history hydration is not a large-history memory optimization.

Verified: `npm run check` (90 tests, strict TypeScript, authored content and planning checks), `npm run build`, and local dev/production HTTP smoke checks including `/cramos/`. After the final recovery guards, all 18 persistence/recovery tests passed again. Coverage includes actual simulated IndexedDB quota aborts, critical-write atomicity, reload ordering/locks/elapsed, clock checkpoints, stale-tab CAS and active conflicts, owner isolation, corrupt/future records, failed quarantine migration, legacy import, file-picker recovery, atomic restore rollback, retained recovery archives, separate retake history, removed-content resume, and durable read/scroll state. Production entry JavaScript is 73.10 kB / 25.44 kB gzip; CSS is 25.67 kB / 6.36 kB gzip; the on-demand attempt validator is 139.29 kB / 10.63 kB gzip. The test-only fake-indexeddb dependency is excluded from built assets; no runtime dependency was added. These are bundle sizes and simulated IndexedDB/DOM checks, not real-device performance or browser conformance results. No commit/push/deployment was performed.

## 6. Generated practice exams

Status: implementation, automated checks and local HTTP verification complete. Browser visual, native dialog, screen-reader and real-browser IndexedDB acceptance remain pending because the browser connection is unavailable. The user deferred Step 7 in favor of local-only operation; release checks in Step 8 remain available.

Add topic/difficulty/type/tag filters, count bounds and insufficient-pool handling, using the shared engine and existing banks. Generate seeded samples without replacement; retakes may overlap but never repeat within an attempt. Exercise forward-only mode, save/resume and results for generated attempts. Complete CR-004 and practice-mode parity.

Delivered: practice setup with topic/difficulty/type/tag filters, exact count bounds, initial count suggestions, zero/insufficient pool states and an explicit smaller-count action. Entire referenced banks validate before filtering, with source/topic/key/Markdown checks and retry/abort. Authored restrictions always intersect learner choices. Pure canonical seeded sampling has no repeats and shares the existing question ordering, choice IDs and engine.

Both kinds use the same renderer, scoring, flags, elapsed timing, optional forward-only mode, one-active-session limit, durable saving, results and recovery. Retakes retain previous results and use a fresh seed. Saved practice selection metadata captures kind, filters, count, bank revisions and canonical eligible IDs; validators replay selected order without reloading banks. Legacy assessment records without kind remain unchanged and valid. Same-definition retakes cannot bypass an active session, and abandoned saved history opens without fetching its definition. App unmount flushes existing drafts without creating a late clock-only revision; pagehide/visibility checkpoints remain.

Verified: `npm run check` (107 passing tests plus planning/content checks and strict TypeScript), `npm run build`, and HTTP smoke checks of the dev app and production preview under `/cramos/`. All 15 JavaScript chunks, the practice definition/count bounds and its referenced sample bank resolved; the test-only IndexedDB simulator is absent from built assets. Practice tests cover canonical 1,000-question sampling, filter intersection/all-tag semantics, duplicate/count/invalid-bank rejection, exact scoring for all four controls, explicit count reduction, zero/minimum bounds, retry/abort, forward-only reload without banks, retake/history/active guards, immutable practice metadata, recovery round trips and legacy fixed-record compatibility. After the final minimum-pool guard, the seven practice engine tests passed again. Production entry JavaScript is 76.83 kB / 26.61 kB gzip; lazy study view is 17.98 kB / 6.32 kB gzip; CSS is 26.30 kB / 6.49 kB gzip; the on-demand private validator is 161.29 kB / 12.02 kB gzip. No new dependency was added. Bundle sizes and simulated DOM/IndexedDB checks do not establish real-device responsiveness or native browser conformance. No commit/push/deployment was performed for this step.

## 7. Optional accounts and sync

Status: deferred by explicit user choice to keep CramOS local-only for now. No provider, hosting, sign-in or retention defaults were accepted. The user wants different sign-in/retention rules if this is revisited. No cloud adapter, SDK, account records or external service was added. UI now explains local progress and manual export/import instead of offering sign-in.

Local-only update verified: `npm run check` (107 passing tests, typecheck, content/planning checks) and `npm run build`. No sign-in, remote sync or provider dependency is included. Native-browser acceptance remains pending.

If accounts are revisited, before service integration resolve provider, hosting, sign-in method, retention and account-removal policy with the user. Add optional authentication, owner isolation, guest import choice, conditional revisions, idempotent writes and explicit conflict resolution. Verify two accounts/devices, lost connectivity, conflicting active attempts and sign-out namespace boundaries. Guest use remains complete. Covers CR-010.

## 8. Release checks and real content

Status: engineering hardening and repeatable release gates implemented locally; final verification is recorded in [RELEASE_CHECKS](RELEASE_CHECKS.md). This step remains open for native-browser accessibility/performance/memory acceptance and development dependency remediation. The user chose to retain sample content for now; real curriculum and public release decisions remain deferred.

Delivered: production asset graph and relative-path checks, validated source-to-artifact content/media integrity, startup/deferred/CSS gzip gates in CI, a reproducible Node-only 1,000-question diagnostic, interruptible large-bank semantic validation and regression checks, improved choice text/control sizing, primary-hover contrast and dark theme tokens. Account scope remains unchanged. See the release report for measured values and outstanding evidence; no public release is implied.

For the current local-only delivery, account-service provisioning and cloud authorization acceptance are deferred with Step 7; they do not block local release checks. Preserve local owner isolation and recovery tests.

Obtain authorized subject/content lists and verify answers/sources. Complete keyboard/screen-reader/contrast checks, both themes, documented desktop browser/device coverage, bundle analysis and measured performance/memory budgets. Confirm invalid content blocks deployment and remote ownership rules are enforced. Choose hosting and release only with the user's deployment instruction. Covers CR-011–014 and the remaining release acceptance criteria.

## Deferred decisions

Real subjects/topic volume, account provider/retention, hosting/domain and public release licensing remain open. They do not block step 1. Phone/tablet layouts, PWA/offline banks, rich authoring, AI-written questions and proctoring require separate scope.
