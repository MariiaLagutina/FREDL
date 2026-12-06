# FREDL "My questions" Page: Layout, Quick Capture and Navigation

## Status

This document records the approved FE-CORE.5 implementation of the
"My questions" page in the visual playground (`playground/`). The values below
are the implemented values in `playground/src/styles.css`,
`playground/src/App.tsx` and `playground/src/QuickCapture.tsx`. They describe
what exists, not new requirements.

The playground is not the production frontend (PD-011 in
`docs/product-decisions.md`). A layout or control shown here is not evidence
that the corresponding product feature exists. See "Functional status" for
what works.

Scope is desktop-first. Narrow and mobile layouts are deliberately deferred.

## Page composition

From a viewport width of 1240px the page has three columns:

1. the sidebar (brand lockup and navigation), `--sidebar-width` 264px;
2. the central reading column: page header, Thought of the Day, Saved
   questions and Synthetic examples;
3. the Quick capture workspace.

The page header spans the first row of the central column. Thought of the Day
and the first Quick capture card start on the same horizontal line.

### Horizontal gutters

One gap, `--zone-gap`, is used three times: sidebar to content, content to
Quick capture, and Quick capture to the right edge of the window. The three
gutters are therefore always equal.

- `--zone-gap` is `max(clamp(32px, 4cqw, 96px), surplus / 3)`. `cqw` is
  measured on the application container, so the scrollbar is excluded.
- The central column takes the remaining width up to
  `--content-max-width: 1200px`. Beyond that width, the surplus is shared
  equally by the three gutters.

Measured gutters: 51px at 1280, 57px at 1440, 76px at 1920 and 214px at
2560 pixels wide.

### Reading measure

Running text keeps a comfortable line length independent of the card width:
the Thought of the Day text, question text and question context have
`max-width: var(--reading-measure)`, which is `68ch`.

### Vertical spacing

The spacing scale is a fixed share of the viewport width, clamped at both
ends, chosen so a 1440px window gives the reference values:

| Token | Value | At 1440px |
| --- | --- | --- |
| `--space-s` | `clamp(16px, 1.3889vw, 24px)` | 20px |
| `--space-m` | `clamp(20px, 1.6667vw, 28px)` | 24px |
| `--space-l` | `clamp(24px, 2.2222vw, 40px)` | 32px |
| `--space-xl` | `clamp(32px, 3.3333vw, 64px)` | 48px |

| Between | Token |
| --- | --- |
| Top of the window and the page header | `--space-xl` |
| Page header and Thought of the Day | `--space-m` |
| Thought of the Day and Saved questions | `--space-l` |
| Saved questions and Synthetic examples | `--space-l` |
| Quick capture heading and the first card | `--space-m` |
| Thought of the Day text and its source line | `--space-s` |

The page header lines have explicit line heights (label 1.25, page heading
1.2, introduction 1.5), so the header height is known in CSS and the Quick
capture workspace can be aligned with Thought of the Day.

### Compact Thought of the Day

The large decorative quotation mark (56px) is limited to the height of one
line of the thought text, so it does not add height below a one-line thought.

## Typography hierarchy

| Element | Font | Size | Weight |
| --- | --- | --- | --- |
| "My questions" page heading | Libre Baskerville | 28px | 700 |
| "Quick capture" and "Saved questions" section headings | Libre Baskerville | 24px (`--type-section`) | 700 |
| "New question" and "Quick note" card titles | Libre Baskerville | 20px (`--type-card-title`) | 700 |
| "Synthetic examples" heading | Libre Baskerville | 18px | 700 |
| Navigation labels | Inter | 22px | 600 |

Colours and the remaining settings are in `docs/design/typography.md` and
`docs/design/colour-palette.md`.

## Quick capture workspace

### Persistent workspace

The "Quick capture" heading and both cards form one workspace. In the
three-column layout it is `position: sticky` at its own starting position, so
it does not move while the central column scrolls. The sidebar is also sticky.
Visually, only the central content scrolls; the page itself remains the
scrolling element, so the mouse wheel works anywhere on the page.

The workspace has the page background. It has no separate background,
divider, border or shadow, so it does not read as a second sidebar.

### Card sizing

Both cards are square and equal. Their size is the smaller of:

- the width share: `clamp(272px, 21cqw, 440px)`;
- the height left below the start of the cards, divided between the two
  cards and the gap between them (`--card-gap`, 16px), keeping a bottom
  margin equal to the top padding (`--space-xl`). The minimum is 220px.

The column width follows the card size, so the three gutters stay equal.

| Window | Card size | Gutters |
| --- | --- | --- |
| 1280 × 720 | 255px | 51px |
| 1366 × 657 | 220px | 54px |
| 1366 × 768 | 276px | 54px |
| 1440 × 900 | 299px | 57px |
| 1536 × 864 | 316px | 61px |
| 1680 × 1050 | 350px | 67px |
| 1920 × 1080 | 400px | 76px |
| 2560 × 1440 | 440px | 214px |

### Short viewports

When the cards would be smaller than 220px, the workspace keeps that minimum
and scrolls on its own (`overflow-y: auto`) instead of clipping controls. Its
scrollbar then takes about 15px, so the cards measure about 205px, for
example at 1440 × 600 and 1440 × 420.

### Breakpoints

| Viewport width | Layout |
| --- | --- |
| 1240px and wider | Three columns; persistent Quick capture workspace |
| 880–1239px | One content column. Quick capture moves above Thought of the Day as a row of two square cards; it is not sticky. `--zone-gap` is `clamp(24px, 4cqw, 48px)`. |
| Below 880px | The two cards are stacked, each at most 340px wide |

Layouts were checked at widths of 640, 860 and 1024 pixels without horizontal
overflow. Narrower screens are not designed.

## Quick capture cards

Both cards share one composition:

- **Surface:** Pale Sage `#E5EBE2` background, 1px border `#C9CFC5`, 16px
  radius.
- **Padding:** 22px top, 22px sides, 16px bottom. The "Quick capture" heading
  is indented to the cards' inner content line.
- **Header:** a 32px icon and the card title on one line, left-aligned with
  the editor below. The icon is shifted 3px left, because the artwork has
  about 3px of empty space on its left.
- **Compact editor:** a textarea that fills the space between the header and
  the actions. It has a Warm Ivory `#FAF6EC` background, a 1px `#C9CFC5`
  border, a 12px radius and Lora 16px text, with the placeholder "Start
  writing your question..." or "Start writing your notes...".
- **Expansion control:** a 30px button in the editor's bottom-right corner,
  with an 18px expand icon.
- **Actions:** a microphone and a save control, each 44 × 36px with a 24px
  outline icon in Deep Mineral Green `#215F55`. They are centred as one
  108px group with a 20px gap, 8px below the editor.

The icons in the card headers are the owner-supplied SVG drawings of a
question in a speech bubble ("New question") and a notebook ("Quick note"),
drawn in `#215F55` with a 3.5px stroke in an 80 × 80 view box. They are
decorative (`aria-hidden`).

Enabled controls get a subtle hover background (`#215F55` at 10%) and a 2px
`#215F55` focus outline. Unavailable controls use `aria-disabled="true"`, stay
focusable with a tooltip that explains why, are shown at 45% opacity and never
run their action.

### Expanded editors

- **New question:** a modal dialog with Question (required), Original
  language (English by default; English, Russian, German, French, Spanish or
  Italian) and Why now? (optional). Cancel closes the dialog and keeps the
  draft in the card. Pressing Enter in the compact editor (without Shift)
  opens this dialog.
- **Quick note:** a modal dialog with one text field and the notice "Notes
  cannot be saved yet. This draft stays in the Quick note card only while
  this page is open."

The compact and expanded editors of a card share one draft, so text moves
between them verbatim.

## Sidebar navigation states

| State | Text colour | Indicator |
| --- | --- | --- |
| Inactive | Muted Oxford Blue `#3F5E7A` | None |
| Hover on an inactive item | Oxford Blue `#163B60` | Two small paw prints |
| Active (`aria-current="page"`) | Oxford Blue `#163B60` | One large paw print |
| Active and hovered | Oxford Blue `#163B60` | One large paw print |

- The navigation text size (22px) and weight (600) are the same in every
  state. There is no text enlargement, text shadow, white outline, vertical
  bar or background highlight.
- The paw print is the owner-supplied drawing, filled `#215F55`, in a
  40 × 40 view box. The active paw is 26px and rotated −12°. The two hover
  paws are 16px, rotated −18° and +12°, and placed diagonally from bottom left
  to top right.
- Every item reserves the same 36 × 32px indicator area to the left of its
  label, so labels never move when a paw appears.
- The indicator area is `aria-hidden`. The active state is announced by
  `aria-current="page"`. Keyboard focus uses the browser's visible focus
  indicator.
- The 120ms colour transition runs only when the user has not requested
  reduced motion. There are no animations.

## Synthetic examples

The synthetic saved-question cards are shown in a separate "Synthetic
examples" section below the user's own questions. Each card has a "Synthetic
example" badge and a dashed stripe, and the section note says: "Illustrative
only. These are not your questions and are never saved."

## Temporary design controls

The temporary Design controls panel is removed from the page. Its code
remains in the playground and opens only when `?design-controls` is added to
the URL, for design work. Its "Section heading size" setting no longer has an
effect, because section headings now use the fixed `--type-section` size.

## Functional status

### Implemented in the playground

- Question capture through the validated application workflow
  (`playground/src/learningMemory/questionCapture.ts`). The text is stored
  verbatim; it is never trimmed, corrected or translated.
- Optional user-written context ("Why now?"), stored verbatim as a context
  entry. Nothing is stored when it is left blank.
- Original language selection.
- Compact and expanded question editors with a shared draft.
- Local persistence in the browser's `localStorage`
  (key `fredl.learning-memory.questions`), in the versioned storage format.
- Restoration of saved questions after a reload. They are listed newest
  first, with the language and the date they were saved.
- Validation and error handling: a blank question is rejected; corrupted,
  unsupported or inaccessible stored data is reported and never overwritten;
  a question is shown only after it has been saved; on a failure the text
  stays in the form; double submission is prevented.

### Not implemented

- Note persistence. Quick note drafts are lost when the page is closed.
- Voice capture. Both microphone controls are unavailable.
- Automatic correction and translation.
- Adaptive resurfacing.
- Navigation between application sections. Only "My questions" exists; the
  other navigation items do nothing.
- Editing or deleting saved questions.

### Known limitations

- **Concurrent writes across tabs.** Each save reads the stored collection
  again and appends to it, so a question saved in another tab is kept. The
  read and the write are still two separate steps: if two tabs save at
  almost the same moment, the later write can replace the earlier one. Other
  open tabs do not refresh their list until they are reloaded.
- Questions are stored only in the current browser profile. There is no
  export, synchronisation or backup.
- Exact alignment of the first card with Thought of the Day assumes that the
  page header does not wrap, which holds in the three-column layout.
- On wide, tall screens the cards stop at 440px, which leaves a large margin
  below them (365px at 2560 × 1440).
- **Dialog focus restoration.** When the "New question" or "Quick note"
  dialog closes (Escape, Cancel or save), keyboard focus is not returned to
  the control that opened it; it moves to the page itself (`<body>`).
