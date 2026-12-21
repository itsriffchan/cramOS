# CramOS Reviewer library redesign

Status: one-page shelf browsing in an illustrated library room and a paged catalog terminal implemented locally, 21 December 2026. Term grouping awaits curriculum assignments and an active-term rule. Native-browser acceptance is open. This plan covers the Reviewers app inside the shared study window, from browsing subjects to opening a reviewer.

The interaction reference is Jungik Lee’s [Interaction Library](https://library.jjangik.kr/). The user’s mockups set the arrangement of the preview cards and oak bookshelf. CramOS uses its own artwork and a small flat lift or highlight on the active cover.

## 1. Replace the banner with library wayfinding

- Start the shelf scene directly below the Reviewer window controls. Give the oak cabinet three quarters of the width and put the beige CRT and its wooden table alongside it. Use larger **OPAC** lettering on the CRT. The backdrop shows a paneled library wall, window, and floor behind both. In narrow windows, a compact version of the tabletop station sits below the cabinet. Activating it opens the catalog terminal and focuses the search field. Keep the year strip on the subject materials view.
- Light the middle shelf and use it for all subject books. Keep the upper and lower shelves dim, with old books, a vase, clock, globe, framed picture, box and plant. Tall covers face outward with a visible spine and page edges. Size the shelves to the window and show up to three covers per page. Older subject records show **Course code TBA**.
- Give the middle shelf a **Subjects** category plaque and a decorative endcap range sign based on the first and last titles. Decoration stays outside the tab order.
- Carry the shelf markers and compact breadcrumbs into the subject’s materials view. Keep its search and sorting controls. In the reader, use the library styling around navigation and keep the reading column, sections, sources and self-check controls easy to scan.

## 2. Preview a subject from its cover

- Keep each cover a native link. Pointer hover and keyboard focus position two cards just above and below the active cover. The upper card lists up to three reviewer titles and the total module count. The lower card shows the subject description. The cards follow the cover across the cabinet and stay within its edges. A small lift marks the cover when motion is enabled.
- Click or Enter opens the subject’s materials. Moving the pointer onto either card keeps it visible. Escape dismisses both without moving focus. The cards show excerpts inside the fixed bookcase. The cover links expose the details to assistive technology, and the materials view provides the complete description and module list for all inputs, including touch.
- Use the manifest’s subject descriptions and reviewer titles. Fall back to the subject’s topic titles if a description is missing. The preview fetches no reviewer documents or question banks. Opening a reviewer still loads it on demand, and banks load on explicit self-check opening.
- `src/features/desktop/ReviewerLibrary.tsx` renders the cabinet and catalog, and reuses `ModeMaterials` for the subject’s files. Returning to the list restores focus to the originating cover or catalog result when present.

## 3. Add the OPAC for off-term subjects

- Center a nearly square green terminal and decorative beige tower on a shared wooden surface against the library backdrop. Use the same tower design on the tabletop and in the open catalog. Hide the catalog tower when the window needs that space for the controls. Leave extra space above the heading and keep the search field aligned with the catalog table. Put the selected year beside the title, and place the return link, result count and page controls below the table.
- Search the selected year’s subjects with reviewers by course code, title, topic or tag. Show up to three matching rows per page with course code, subject title and module count. Typing or clearing returns to page one. Open a subject by clicking its row or pressing Enter on the title link. Returning restores the query, page and focus.
- Start with an **All books** catalog using the existing manifest. All eligible subjects can appear on the shelves while term information is unavailable. The current content contract records year membership and has no term assignments.
- Once the term labels, assignments and how to choose the active term are confirmed, add validated optional term membership to subject metadata for each applicable year. Put current-term subjects on the shelves and include off-term subjects in **All books** and an **Other terms** catalog filter. Keep unassigned subjects discoverable in the catalog and visible on the shelves until classified. Verify multi-term subjects and keep term grouping separate from year-route eligibility, so a same-year off-term bookmark still opens.
- Update the data contract, schema, types, representative sample fixtures and validation tests together when adding term metadata. Any category taxonomy can come later when the real subject list is available. The initial plaques and range signs need only existing titles.

## 4. Verify and record acceptance

- Run `npm run check` and `npm run check:release` after implementation. Cover focus and pointer previews, Escape, opening and returning to a subject, direct search from the computer, paged shelves and filtered results, empty states, missing course codes and descriptions, and year boundaries. When term grouping lands, cover current, off-term, multi-term and unassigned subjects. Check that browsing and previewing make no reviewer or bank requests.
- In Chromium and Firefox, check 1280 × 800 and 1440 × 900, the restored and maximized window, 200% zoom, both themes, reduced motion and touch input. Verify that long titles and descriptions wrap, preview text remains readable, the pointer can enter the preview, visible focus follows keyboard navigation, and a screen reader can reach the descriptions without announcements on mouse movement. Record the browsers, results and any gaps in [Release checks](RELEASE_CHECKS.md).
- Walk through shelf or catalog → subject → reviewer → self-check → Back. Confirm preserved read position and read marks, same-window navigation, and working direct links. Keep Step 8 open for its separate release acceptance items.

Land the shelves, previews and catalog search together with their checks and documentation. Term classification can follow once curriculum assignments and an active-term rule are available.

## Cabinet texture

The built-in ImageGen tool produced the original [oak texture](../src/assets/reviewer-oak.webp), encoded for the app as a 672 × 672 WebP.

> Use case: photorealistic-natural. Asset: a flat oak texture for the back panel and wood trim of the CramOS library shelf. Generate an original edge-to-edge material sample of lightly aged honey oak, directly face-on with even diffuse light. Mostly vertical grain, fine pores, and a few restrained knots, like finished old library furniture. Fill the whole square with one continuous wooden surface. No perspective, shelves, books, hardware, seams, labels, letters, framing, or objects. No vignette or harsh shadows. This is a web texture over which CSS will draw the cabinet. Do not reproduce the user's mockups.

## Room and desk artwork

The built-in ImageGen tool produced the [library room](../src/assets/reviewer-library-room.webp) and [tabletop computer](../src/assets/reviewer-catalog-table.webp). The 1280 × 720 backdrop and 600 × 512 desk cutout are local WebP images. The cutout retains transparency so the room shows behind and beneath the desk. The catalog link provides the visible label, accessible name, focus and activation.

Room prompt

> Use case: photorealistic-natural. Asset: a wide background plate for the CramOS Reviewer library. Show a realistic old university library alcove viewed nearly straight on, with softly lit aged olive plaster, dark honey-oak wainscoting and baseboards, a tall frosted multipane window toward the right, and a worn oak plank floor visible across the lower quarter. Quiet warm lamp light complements diffused afternoon light. Keep the left three quarters understated because a large interactive oak book cabinet will cover that area. Leave clear wall and floor space near the right-center for a separate catalog table to be composited. Landscape framing, realistic perspective and material detail. No people, furniture, shelves, computer, labels, lettering, logos, or watermark.

Desk prompt

> Use case: product-mockup. Asset: an original furniture and computer cutout for the CramOS Reviewer library. Show a complete vintage dark honey-oak library table with a real, thick worn tabletop, modest drawer and visible legs down to the feet. Set a recognizable beige mid-1990s CRT monitor, compact PC tower and wired keyboard physically on the tabletop with convincing contact shadows. The CRT glass glows softly green with a blank screen. View nearly straight on with a gentle look down so the desktop surface and tabletop depth are visible. Warm diffuse light from the upper right, tactile wood and plastic. Center the tightly framed whole object on a genuinely transparent alpha background, including transparent space between the legs. No surrounding room, floor plane, people, branding, text, or watermark.

## OPAC keyboard experiment

The `test/opac-keyboard` branch shows a full-width beige keyboard on the tabletop beneath the terminal. The function row, navigation cluster and number pad are separate sections. Its keycaps follow physical key presses and releases while the search field has focus. The browser’s search field handles typing and shortcuts. The visual keyboard hides in short windows to give the results room.

The [reference computer cutout](../src/assets/reviewer-reference-computer.webp) is a 972 × 583 WebP edited from the user’s attachment with the built-in ImageGen tool. The library shelf uses the full assembly on the existing desk. The open terminal uses the tower from the same cutout.

> Use case: background-extraction. Edit the exact vintage beige desktop computer photograph attached to the last user message. Remove only its pure white studio background and the empty white margins, replacing all those pixels with genuine transparency. Preserve the actual reference objects, proportions, front-facing composition, cream/olive color, CRT with blank dark screen, original tower bays, keyboard, cables and mouse, all at exactly their original relative positions and geometry. Keep the whole computer ensemble visible from top edge to keyboard and mouse. Trim excess blank space to a small uniform transparent margin. No floor, table, cast shadow outside the objects, added text, glow, logos, redraw, or new equipment. This is a transparent cutout to place on an existing wooden table in a library UI.
