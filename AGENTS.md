# CramOS agent instructions

CramOS is a desktop-inspired study workspace for years 1–3. Current scope is planning plus a standalone HTML mockup. Do not treat the mockup as a production study engine or initialize an application without an implementation request.

Read [requirements](docs/REQUIREMENTS.md), [design](docs/DESIGN.md), [data contract](docs/DATA_FORMAT.md) and [architecture](docs/ARCHITECTURE.md) before changing product behavior. Contributor workflow: [CONTRIBUTING.md](CONTRIBUTING.md).

- Existing map: `docs/` specifications, `mockup/index.html` visual prototype, `tools/check-planning.cjs` planning checks. The architecture tree describes future code, not existing files.
- Current verified runtime: Node is available. Planning check: `node tools/check-planning.cjs`. Open `mockup/index.html` directly for manual preview. No package manifest exists; install/dev/typecheck/lint/content-validation/test/build commands are pending. Verify actual scripts when initializing; update both root guides.
- Proposed stack: Preact, TypeScript, Vite, plain CSS. Use cohesive modules. Keep scoring, selection, transition guards, timing and persistence outside visual components; assessments and practice share one engine. Do not add dependencies without a purpose and bundle-size rationale.
- Content contracts are authoritative in DATA_FORMAT. Use stable IDs, correct choice IDs rather than display positions, exact scoring and accurate source/license metadata. Keep learner data out of public content. Validate structure and references; examples in docs are fixtures, not real curriculum.
- Preserve elapsed-only timing, post-submit graded answer reveal, immutable submitted results and forward-only commits across reload/Back/sync. No silent count reduction or content rescore. Client answer keys are inspectable.
- Year choices are filters, not authentication profiles. Guest works without sign-in. Optional accounts sync progress; isolate owners, preserve conflicting records and never silently import guest data.
- Use semantic native controls, visible focus, labeled media/fields, keyboard-operable windows and reduced motion. Never intercept typing/browser/OS shortcuts. No essential drag dependency. Mobile/tablet layout is future scope.
- Preserve light and optional dark appearances across every view; `cramos-theme` is a device-only preference. Guard storage failures and keep theme changes independent of study state.
- Checks by change: docs/mockup → planning checker and manual desktop/keyboard preview if available; content → future schema/reference validation and independent answer review; engine → relevant scoring/selection/transition tests; persistence/auth → reload, isolation, migration and sync/conflict tests; UI → critical flow/keyboard/focus/contrast checks and bundle measurement. Run actual build/type checks once configured.
- Change contract, engine, examples and docs together when behavior changes. Never report unrun checks as passed. Keep recommended defaults and unresolved choices labeled.
- Whenever preparing or discussing Git/GitHub commits, always suggest that the user keep each commit focused on one feature or one coherent fix. Keep that feature's code, relevant checks and documentation together; suggest separate commits for unrelated changes, and never rewrite existing history without an explicit request.
- Report what changed, what was checked, and material limitations. Do not claim the six planning docs or static mockup constitute the complete MVP.
