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

Implemented the approved leather-desk preview. Subject paper lists and fixed-assessment setup, questions and results sit on a stitched bottle-green mat with oak visible around it. Cream stationery and dark ink are consistent in both themes. The decorative clip stays outside the tab order. Earlier dark paper trials were removed from the assessment stylesheet. All 130 aggregate tests passed. Browser checks covered paper lists, resumed questions and original results across both appearances.

Current appearance follows the device theme. Light uses brown leather and cream paper on oak. Dark uses bottle-green leather and the HTML preview's navy paper on shaded oak. No independent paper preference is added. The mat fills short window views and grows with longer documents. Folder browsing also uses the mat.

Two-paper layouts now separate fixed-assessment setup into an overview/facts sheet and an instructions/Start sheet. Submitted results separate score/timing/retake from filtered answer review. At narrow container widths the sheets stack in reading order. Existing StudyOptions provides facts and controls separately without duplicating navigation/scoring rules. Scoring, frozen result content and commit handlers remain shared.

Compact setup now uses concise facts, paired label/value rows and reduced sheet spacing so the standard sample setup fits the normal window. Fixed-assessment results show one filtered question per sheet with Previous question and Next question, disabled at boundaries. Changing the filter returns to the first matching question. Sources expand on demand, while recovery export remains available beside Back. Ordinary sample review pages fit without scrolling; long authored content, expanded sources and text zoom retain ordinary scrolling.

Full-screen refinement replaces the compact 11–12px paper layout. Setup and results use equal paper columns, readable 14–16px body text, larger headings and full descriptive facts. Start/Retake and review navigation use remaining sheet height. Below 900px container width, sheets stack. Height-specific spacing supports shorter full-screen desktops without reducing text. The window is not automatically maximized.

## Active assessment sheet and folder index

The live fixed assessment uses a full-screen paper with prompt/media/sources on the left and native answer fields on the right. A folder tab on the sheet edge shows current/total questions. Hover, focus or activation opens the index, ten questions per group. Escape closes it and returns focus to the tab. Group controls never navigate the attempt. Only question activation requests the existing awaited navigation commit. Forward-only locks and disabled save-failure state remain enforced.

At wide desktop sizes, the question body alone scrolls when needed. Timer, question heading, index tab and the action row remain on the sheet. Narrow windows retain the stacked document flow. The mat and theme materials are unchanged.

Centered-paper follow-up restores a 760px maximum question-sheet width with balanced margins and stacked prompt/answers. The question-folder tab sits on the right. Hover, focus and click open it. Pin/unpin is a visit-only toggle with a decorative red pushpin; pinning keeps the index open across question changes. Escape dismisses the transient opening without removing a pin. At wide sizes it opens outward, otherwise inward. Removed fixed-assessment visible timer, free-navigation label, closing notice, mat inscription and per-session snapshot button. Timing still derives from the saved engine clock. Recovery export remains in taskbar progress controls. The practice timer and export remain intact.

Connected pull-out paper replaces the separate index panel. The numbered sheet and vertical trapezoidal tab form one translated piece, initially concealed behind the centered assessment. Hover peeks it open after 140ms, clicking the tab toggles a persistent open state for the visit, and a second click releases it. No separate index title or pin is rendered. Reduced motion removes the transition. Ten-question groups retain navigation arrows when needed; practice keeps its original navigator.
