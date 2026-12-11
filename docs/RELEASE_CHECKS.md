# CramOS local release checks

Step 8 engineering work, recorded 2026-12-11. Current delivery remains **local-only with sample content**, as requested. This report does not approve public release. Accounts/sync stay deferred; phone/tablet layout stays future scope.

## Repeatable commands

```sh
npm ci
npm run check
npm run check:release
npm run measure:selection
npm audit
npm audit --omit=dev
npm run preview
```

Use `npm.cmd` on Windows if PowerShell blocks `npm.ps1`. Run the benchmark without the test suite/build running concurrently. Audit commands require registry access. CI runs install, aggregate checks and `check:release`; it does not deploy. A local pass is not evidence of a GitHub Actions run.

`check:release` builds first, then checks the Vite asset graph, transitive static and dynamic dependencies, relative HTML asset URLs, missing assets, gzip budgets, shipped manifest schema/relationships, current resource metadata, content-addressed document hashes and exact agreement with validated authored documents/media. Invalid content fails the build before Vite runs. Previous hashed content files remain available by the existing publication policy; this check does not promise removal of historical bundles or inspect a remote deployment.

## Bundle budgets

The gate sums gzip bytes per distinct file using Node's default gzip settings. Startup includes the static entry plus the JSON parser, catalogue validator and conditional private-record validator used during progress restoration, along with their static dependencies. This is more conservative than reporting only the entry filename. The remaining deferred budget includes every other view/validator, including reviewers and recovery, so it bounds the additional study code too. Shared files count once. Core engine/store code already in the shell counts toward startup; the views and content validators remain split.

| Measure | Recorded result | Budget |
| --- | --- | --- |
| Startup JS upper bound | 44.48 KiB gzip | 80 KiB |
| All remaining deferred JS | 44.69 KiB gzip | 50 KiB |
| Initial CSS | 6.31 KiB gzip | 35 KiB |
| Catalogue | Five sample documents, one original SVG | Sources remain samples |

Final command output is authoritative if subsequent edits change these values. Bundle sizes do not establish rendering or interaction performance.

## Large-bank diagnostic

Reproduction uses the actual strict JSON parser, standalone bank validator, semantic/Markdown validation and practice sampling, with a fresh client and an in-memory response each iteration. The synthetic bank repeats the original fixture's four question types under unique IDs: 1,000 questions, 472,905 JSON bytes, selecting 50. Ten warmups precede 30 samples. It does not represent real curriculum complexity or network time.

Measured on Windows `10.0.26300`, x64, AMD Ryzen 5 7430U, 12 logical CPUs, approximately 15 GiB reported RAM, Node 24.14.1. Native-browser versions, rendering and throttling are not part of this diagnostic.

| Node-only elapsed measure | Median | p95 | Maximum |
| --- | --- | --- | --- |
| Strict load and semantic validation, including yields | 54.97 ms | 75.47 ms | 83.92 ms |
| Seeded selection | 1.44 ms | 2.32 ms | 2.39 ms |
| Combined | 56.48 ms | 77.79 ms | 85.20 ms |

Bank semantic validation now yields through a short-lived MessageChannel every 50 candidates and checks cancellation before continuing. It still validates excluded questions; chunking never permits a partially validated bank to start a session. Channels close after each yield. Regression coverage verifies cancellation and invalid questions near the end of a large bank.

The Node event-loop delay diagnostic recorded p95 31.11 ms and maximum 69.14 ms. This is not a browser task trace, and the maximum exceeds the 50 ms task target. **Large-bank responsiveness is not accepted yet.** Profile strict parsing/schema validation, semantic batches and GC in the target browsers; reduce work or move parsing/validation to a worker if measured tasks exceed 50 ms. Total yielded loading time is distinct from the longest uninterrupted task. Do not claim this change meets the browser performance budget.

## Accessibility work and limits

Code inspection corrected question navigator and progress-tool activation heights to at least 44px, choice answer text to 16px, primary-button hover colors to retain their contrasting foreground/background pair, and dark muted/control tokens. The progress disclosure no longer adds an unnecessary outer top margin in the header.

An sRGB/WCAG token calculation covers text, muted text, links, focus and meaningful control borders against window/chrome/panel/card/hover/selected/callout surfaces in both themes, plus primary text on the accent. All 36 pairs per theme meet the assigned 4.5:1 text or 3:1 focus/control threshold; the lowest meaningful-control pair is 3.16:1 in light and 3.14:1 in dark. Recheck after changing tokens. This calculation excludes composited wallpaper/translucent surfaces, disabled opacity, native controls and actual rendering; it is not a contrast or accessibility conformance audit.

Native-browser acceptance is blocked in this environment: the browser access host is unavailable, and Computer Use stopped because URL policy enforcement is unsupported for the available Windows browser. No alternate UI automation was used to bypass that stop. DOM tests do not verify native modal focus trapping, screen-reader announcements, layout or zoom.

## Remaining acceptance before release

| Area | Required evidence / action | Status |
| --- | --- | --- |
| Engineering | Aggregate checks, production artifact gate and HTTP byte checks at `/cramos/` | Passed locally; details below |
| Desktop coverage | Current Chromium and Firefox; record versions, OS/device, 1280×800 and 1440×900, both themes | Pending browser access |
| Keyboard and assistive technology | Year → folder → reviewer/self-check → assessment/practice → results; four native field types, visible focus, window restore/minimize, Escape/cancel, modal trapping, save/error announcements; screen reader and 200% zoom | Pending browser access |
| Saving in real browser | Free and forward-only answers/flags across reload/Back/year switch; submitted history and retakes; private/blocked storage, recovery export/import and failed-save retry | Automated DOM/IndexedDB coverage; native checks pending |
| Visual contrast | Primary hover, selected/focused/disabled controls, native selects, dialogs and translucent chooser surfaces in both themes | Token checks only; rendered checks pending |
| Device performance | LCP ≤2.5s, INP ≤200ms, CLS ≤0.1 with recorded CPU/network throttling; 1,000-question task trace | Pending; Node diagnostic is not acceptance |
| Memory/history | Ten reviewer/study open-close cycles with post-GC heap snapshots; large saved-attempt history and listener/timer retention | Pending; owner history currently hydrates in memory |
| Dependencies | Review/remediate development advisory chain and rerun full audit | Five moderate development findings; zero production findings on this date |
| Public content/release | Approved subjects/materials and independent answer/source review; project/content licensing; hosting/domain and explicit deployment instruction | Samples retained by choice; public release undecided |

The five moderate audit findings follow `@preact/preset-vite → vite-prerender-plugin → node-html-parser → css-select → css-what`. npm offered a preset downgrade rather than a compatible direct update. No forced downgrade or cross-major override was applied. Upstream advisories identify css-what 8.1.0 as patched: [selector serialization](https://github.com/advisories/GHSA-4x64-245j-54h4), [deep parser nesting](https://github.com/advisories/GHSA-2xp8-p559-r942), [nested serialization](https://github.com/advisories/GHSA-9j36-46c5-8qff). These are development-chain findings, separate from the zero-finding `--omit=dev` result; that result is not a security guarantee.

## Final local verification

- `npm run check`: strict TypeScript, five authored documents, planning checks and **111 passing tests**. An earlier run hit the reader's 1-second cold-load readiness timeout while a competing benchmark ran; the isolated reader passed. Its readiness allowance is now 3 seconds, and the full rerun passed. This timeout is not a performance assertion.
- After strengthening the semantic-yield cancellation test to exclude parser/network awaits, all 11 practice-engine/release-gate tests passed again. The final build also typechecked that change.
- `npm run check:release`: production build and artifact gate passed; 15 JavaScript chunks, five current documents and one image. Exact gzip counts: startup 45,551 bytes; remaining deferred JS 45,761 bytes; initial CSS 6,460 bytes.
- Final production HTTP smoke check: 24 app/JS/CSS/catalogue/document/media files matched built bytes at `/cramos/`; JavaScript MIME types were correct, and the server root redirected to the app base. The temporary preview server was stopped afterwards. HTTP checks do not run application interactions.
- `npm audit --omit=dev`: zero findings. Full audit: five moderate development-chain findings as documented above. No dependency versions or lockfile changed.
- Static token contrast: 36 pairs per theme passed the thresholds described above. Native-browser acceptance and real-device performance/memory were not run.

No commit, push, service provisioning or deployment was performed. Keep a future commit focused on this coherent release-hardening change, with its checks and documentation together.

## Taskbar-only desktop follow-up

The desktop top bar is removed. The study stage now fills the viewport, with a decorative CramOS/year wordmark replacing the wallpaper slogan. The taskbar remains 48px with 44px activation targets: save/recovery at left, window launchers in the center, and theme beside the clock at right. Recovery tools open upward and automatically expand on failures, temporary use or quarantined records. Normal windows leave 20px above the taskbar, and maximized windows/Start leave 8px. The chooser retains its header; the original mockup is unchanged.

Start contains subject/guide/Continue links and a footer with the Guest/local-progress profile and Switch year. The profile opens existing local-progress information and returns focus to Start when dismissed. Account switching belongs here if accounts are implemented later; no provider or account support was added. Shared Taskbar chrome also supplies theme and year recovery before private progress initialization succeeds, while the save disclosure remains mounted outside it.

Verified locally: `npm run check` (strict TypeScript, content/planning checks and **112 passing tests**) and `npm run check:release` (production build, asset/content integrity and gzip budgets). Tests exercise taskbar appearance without closing the reviewer, Start profile focus restoration, usable theme/year recovery after storage opening fails, and actual Start → year chooser → another year → resume navigation preserving locked exam answers. No dependencies changed. Latest gzip counts: startup JS 45,704 bytes; remaining deferred JS 45,764 bytes; initial CSS 6,648 bytes. Rendered layout, native focus/contrast and performance acceptance remain pending because browser integration is unavailable. Keep this desktop-chrome feature, its tests and related documentation in one focused commit.
