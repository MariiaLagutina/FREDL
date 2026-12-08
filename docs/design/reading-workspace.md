# FREDL Reading Workspace: Specification and Foundation

## Status

This document records the agreed product requirements for the **Reading**
section and the **RW.0–2** workspace implemented in the visual
playground (`playground/`).

As with the rest of the playground ([PD-011](../product-decisions.md#pd-011-prototype-and-playground-status)),
a layout slot or unimplemented tool section here is not evidence that the
corresponding product feature exists.

| Kind | State |
| --- | --- |
| Implemented (RW.0–2) | Navigation between **My questions** and **Reading** in `App.tsx` with permanent `FREDL_mascot_v1.png` in the shared sidebar (no layout shift across sections) and preserved active document/reading context; lazily loaded `ReadingWorkspace` with two modes (**Single page** continuous vertical scrolling, windowed for large PDFs, and **Two pages** discrete spread-by-spread navigation with wheel/keyboard/arrow support); saved reading preferences (`Single page` + `Fit page` by default); magnifying-glass zoom controls, `Fit width` and `Fit page`; reading position preservation and restoration on reopen (`name:size`); bottom arrow-icon page navigation with spread range display and automatic updates while scrolling; independently collapsible left navigation sidebar and right-hand navigation panel on Warm Ivory (`Last reading position` active with previous-position return; `Bookmarks`, `Highlights`, `Notes`, `Questions`, `Thoughts`, `Return later` collapsed and marked `Unavailable` only when expanded); horizontally mirrored reading retriever illustration (`assets/brand/illustrations/reading-retriever.webp`, derived from `Fredl_sofa.png`) at the bottom-right of the right panel when sufficient empty space is available; temporary `Open PDF` button in the empty state until **My library** is implemented. |
| Preserved | The temporary `?pdf-viewer` technical verification surface (`PdfViewerSandbox`) and lazy-loading isolation: opening **My questions** loads no React-PDF or PDF.js code. |
| Not implemented (agreed requirements below) | In-document search, highlights, bookmarks, `Return later` from Reading, source-linked notes/questions/thoughts, My questions filtering/sorting integration, search-session preservation, optional feedback, document/passage comparison, optional translation/explanation, and user-configurable tool visibility. |

## Agreed Reading Requirements

Reading is designed for non-linear technical and scientific study, grounded in
verifiable page provenance.

### Capabilities

- **PDF reading, navigation and in-document search:** render original PDF pages
  with selectable text and link annotations, move between pages, zoom, and
  search within the opened document.
- **Highlights, bookmarks and Return later:** mark passages, bookmark locations,
  and defer a source or passage to `Return later` under user control.
- **Source-linked notes, questions and thoughts:** capture notes, questions, and
  thoughts linked to the active document and exact physical page.
- **Integration with existing My questions:** connect source-linked records
  with the `My questions` workspace, including source and date filters and
  chronological sorting.
- **Search session preservation:** preserve the active search session when
  opening a source in Reading and returning from it.
- **Optional feedback:** allow optional, non-intrusive feedback on whether a
  source helped (`Answer found`, `Partial answer`, `No answer`, or
  `Opened without feedback`).
- **Document and passage comparison:** compare passages or explanations across
  documents side by side or in context.
- **Optional translation and explanation:** request optional translation or
  model-added explanation while keeping source text and generated prose visually
  distinct.
- **Configurable, collapsible reading tools:** allow reading tools in the
  workspace panel to be collapsed or configured without cluttering the page.

### Guardrails (What Reading Must Never Introduce)

- No reading completion percentages or progress bars.
- No productivity targets or reading streaks.
- No compulsory feedback.
- No reminders about unfinished reading.
- No pressure to finish documents or review every search result.

FREDL remembers the user's interaction with knowledge without imposing
obligations.

## Future Integration Requirements (Specification Only)

*Not implemented in RW.0–2; recorded for subsequent steps.*

### Shared Knowledge Records

Questions and Thoughts displayed in Reading must reuse the existing **My
questions** domain models and storage:

- Do not create separate copies or independent storage for source-linked
  questions and thoughts.
- Existing records should support optional source references, including
  document identity, page and selected passage.
- Records created in Reading must appear in My questions.
- Changes to a record must be reflected in both workspaces.
- Source-linked records must support `Return to this page` navigation.
- Reading must display records associated with the active document.
- My questions must support filtering by source and date, and chronological
  sorting.
- Independent questions and thoughts must remain fully supported.
- Preserve original wording, language, editing history and `Why now` context.

### Future Reading Tools

- Navigation through the original PDF outline when available.
- Search within the active document.
- Bookmarks and persistent text highlights.
- Source-linked notes.
- Contextual actions for selected text.
- Document and passage comparison.
- Optional translation and explanation.

## Workspace Design (RW.0–2)

### Layout and Visual Comfort

The Reading workspace preserves the established FREDL design system
([colour-palette.md](colour-palette.md), [typography.md](typography.md),
[my-questions-page.md](my-questions-page.md)):

- **Sidebar:** Pale Sage (`#e5ebe2`) with Warm Stone (`#d7d0c3`) border,
  `FREDL_mascot_v1.png` in the brand lockup, `FREDL` wordmark, and paw-print
  navigation, kept geometrically identical across all sections so switching
  between **My questions** and **Reading** causes no layout shift. The sidebar
  can be collapsed on Reading and re-opened from the top bar; the same
  remembered preference hides it in every section (see
  [my-questions-page.md](my-questions-page.md#hiding-the-navigation-sidebar)).
- **Main surface:** Warm Ivory (`#faf6ec`) background, Oxford Blue (`#163b60`)
  primary ink, Deep Mineral Green (`#215f55`) and Sage Accent (`#528278`)
  controls, Libre Baskerville / Lora / Inter typography.
- **PDF stage:** warm beige (`#EDE8DD`) surrounding area with crisp,
  distinguishable page boundaries (white page surface, subtle border and
  shadow). Original PDF colours, including scientific figures and
  illustrations, are preserved without colour filters.
- **Document import boundary:** document selection and import belong to
  **My library**, so no visible PDF import controls or technical file metadata
  (file size, standalone page-count lines, or redundant `READING` labels)
  appear in the Reading interface.

### Controls and Modes

1. **Compact top bar:** left-sidebar toggle, compact document title,
   **Reading mode** selector (**Single page** / **Two pages**), magnifying-glass
   zoom controls (`Zoom out`, percentage readout, `Zoom in`), **Fit width** and
   **Fit page** scaling buttons, and the right-hand navigation panel toggle
   (shown when a document is open).
2. **Defaults and reading behaviour:** Reading defaults to **Single page** and
   **Fit page** when no saved preference exists, and remembers the user's
   reading preferences. **Single page** uses windowed continuous vertical
   scrolling with warm beige gaps between pages. **Two pages** displays one
   complete book spread at a time (`1–2`, `3–4`, …, and trailing odd page) with
   discrete spread-by-spread navigation via bottom arrows, keyboard
   (`ArrowLeft`/`ArrowRight`, `PageUp`/`PageDown`) or scrolling gestures
   (allowing normal scrolling inside a manually enlarged spread without skipping
   multiple spreads). Changing mode, zoom, sidebar visibility or switching
   between **Reading** and **My questions** preserves the active document and
   reading position; reopening a document restores its last reading position.
3. **Bottom page navigation:** compact arrow icons (`Previous page` /
   `Previous spread`, `Next page` / `Next spread`), page number input, active
   spread range in **Two pages** mode, and total page count centred below the
   PDF stage, updating automatically during single-page scrolling.
4. **Configurable panels:** both the left navigation sidebar and the right-hand
   navigation panel collapse independently so the document uses the available
   space. The right-hand panel remains visible in the empty state (unless
   collapsed by the user) with document-specific actions disabled and no
   invented page numbers, keeping the workspace geometry consistent before and
   after opening a document. A temporary `Open PDF` button is shown in the
   empty state until **My library** is implemented.
5. **Fit page centring:** in `Fit page` mode the active page or spread is
   centred horizontally and vertically with equal top and bottom spacing and no
   fragments of adjacent pages. Clicking `Fit page` again restores the centred
   position, while normal continuous scrolling in `Single page` mode remains
   free without forced snapping.
5. **Right-hand navigation panel:** rendered directly on Warm Ivory without an
   enclosing white card, with individual icon-based expandable sections:
   **Last reading position** (remembered per document using simple `name:size`
   identification, with return to the previous location after jumping) and
   future sections (**Bookmarks**, **Highlights**, **Notes**, **Questions**,
   **Thoughts**, **Return later**) kept collapsed by default and marked
   `Unavailable` when expanded until implemented. The horizontally mirrored
   `reading-retriever.webp` illustration sits in the bottom-right empty space
   below the sections so Fredl faces the document, and is hidden when expanded
   sections need the space, when viewport height is insufficient, or when the
   right panel is collapsed.
