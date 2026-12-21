# CramOS assessment implementation plan

Use the approved eight-subject desk demo as the visual reference. Deliver this feature before the practice redesign. Keep the existing study engine, saved attempts and local-only ownership rules.

## Scope and sequence

1. Build a dedicated assessment desk from the current-year manifest. Display subject folders in four columns and two rows for eight subjects at the default window size. Each native link includes its course code, subject title and actual assessment count. Use the existing oak texture. Extra subjects continue in additional rows with ordinary scrolling. Smaller windows use fewer columns without hiding subjects.
2. Open the subject into a cream paper list on the desk. Reuse material search, sorting and resource links. Keep unknown subject routes recoverable and prevent other-year content from appearing. Return to the desk through All subjects.
3. Style fixed assessment setup as a paper cover sheet. Preserve actual question counts, existing passing threshold and navigation explanations, optional exam mode, saving notices, error recovery and Start guards. No authored counts or settings are invented.
4. Preserve the shared runner and results behavior. Paper browsing and setup are the visual scope of this feature. A later shared-runner pass can add result artwork without changing frozen scores, retakes or history.
5. Verify aggregate checks, release budgets and browser rendering in both themes at 1280 × 800 and 1440 × 900. Check eight long subjects, empty years, keyboard folder activation and returning to the desk. Existing assessment and persistence tests must continue to cover free/forward navigation, all question fields, submit, reload and retakes.

## Acceptance

Eight subjects remain visible in the normal desktop window. Every folder has a visible keyboard focus indicator and requires no hover or drag. The subject page retains search and sort. Browsing uses the manifest without loading question banks. Starting an assessment continues through awaited session commits. Practice and Reviewer behavior stays covered by the aggregate suite.

Keep this feature's source, checks and documentation in one focused commit. The demo uses fictional subjects only. Production uses authored content. Record actual verification below and keep remaining release acceptance open.

## Implementation detail and recovery

AssessmentDesk owns manifest-only folder rendering. ModeApp delegates fixed assessment browsing to it and continues to use ModeMaterials for search and sort. Subject eligibility is the intersection of the current year and resources of kind assessment. Missing course codes show an explicit TBA label. Accessible folder names begin with the subject title and include code and count.

The desk uses a container query for two-column layouts. Eight folders use two rows at desktop width. More than eight subjects remain reachable by scrolling. Paper setup styling is limited to fixed-assessment setup, leaving native fields, confirm dialogs and shared engine controls intact.

## Additional acceptance cases

- One paper uses the singular label. No-subject and unavailable-subject routes provide recovery.
- Long titles wrap within folder labels and course codes wrap within tabs.
- Subject eligibility, folder counts and paper list all derive from the same manifest.
- Closing returns focus to the existing launcher through the desktop shell.
- Browser Back and material Back retain the existing navigation model.
- Storage failure continues to disable Start and editing through the existing session coordinator.
- Submitted results remain immutable. Retakes keep original results in history.
- Confirm that selecting a folder loads no bank before starting the assessment.
- Record browser gaps explicitly. Do not mark Step 8 complete from unit checks.

## Verification

Implemented the manifest-driven desk, native subject links, searchable paper list and fixed-assessment cover styling. Aggregate checks passed all 129 tests. The release gate passed with initial JavaScript 52,102 bytes gzip, deferred JavaScript 45,835 bytes and CSS 14,296 bytes before the final cover padding rule. Browser inspection confirmed the live sample desk, paper list and setup rendering. Final cover spacing was strengthened after that inspection. Full eight-subject production fixture coverage, dark-theme inspection, zoom and assistive-technology acceptance remain open. The existing sample catalog has three subjects. The standalone demo retains its eight fictional subjects.

Final release gate passed after the cover spacing adjustment. Gzip sizes were 52,099 bytes initial JavaScript, 45,827 deferred JavaScript and 14,316 CSS. No dependency changes.

## Demo fidelity follow-up

The assessment design now carries through folder browsing, paper list, cover setup, active questions and saved results. Folders reproduce the demo's paperclips, angled covers, cream labels and lift on hover or keyboard focus. Reduced motion suppresses the lift. The shared answer fields retain their real event handlers and disabled state. The actual score summary receives the double-border ink stamp treatment. Full question explanations, sources, flags, retakes, recovery export and original frozen scores remain available.

Styles are isolated under the fixed-assessment file container and imported after shared study styles. Practice and reviewers continue to use their existing appearance. Dark paper uses warm dark surfaces and readable cream text. Production subject titles and codes come from authored metadata, so generic book line art replaces the fictional demo's subject-specific illustrations.
