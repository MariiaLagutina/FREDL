# FREDL "My questions" Page: Layout, Quick Capture and Navigation

## Status

This document records the approved implementation of the "My questions" page
in the visual playground (`playground/`): the FE-CORE.5 layout, Quick capture
and navigation, and the saved-record work that followed (thoughts, record
editing and deletion, saved-record tabs). The values below are the implemented
values in `playground/src/styles.css`, `playground/src/App.tsx`,
`playground/src/QuickCapture.tsx`, `playground/src/SavedRecords.tsx` and
`playground/src/editors.tsx`. They describe what exists, not new
requirements.

The playground is not the production frontend (PD-011 in
`docs/product-decisions.md`). A layout or control shown here is not evidence
that the corresponding product feature exists. See "Functional status" for
what works.

Scope is desktop-first. Narrow and mobile layouts are deliberately deferred.

## Page composition

From a viewport width of 1240px the page has three columns:

1. the sidebar (brand lockup and navigation), `--sidebar-width` 264px;
2. the central reading column: page header, Thought of the Day, and the
   saved records ("Saved questions" and "Saved thoughts");
3. the Quick capture workspace.

The page header spans the first row of the central column. It contains only
the "My questions" page heading. Thought of the Day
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
| "Saved questions" heading and the first card, the empty-state message or the error | `--space-m` |
| Saved questions and Saved thoughts (stacked layout) | `--space-l` |
| Saved-record tabs and the first card, the empty-state message or the error | `--space-m` |
| Quick capture heading and the first card | `--space-m` |
| Thought of the Day text and its source line | `--space-s` |

The page heading has an explicit line height (1.2), so the header height is
known in CSS and the Quick capture workspace can be aligned with Thought of the
Day.

The "Your learning space" label and the introduction "A place for thoughts
worth returning to." were removed from the page header on 6 December 2026
(FE-CORE.5). The Quick capture geometry was recalculated for the shorter
header.

### Compact Thought of the Day

The large decorative quotation mark (56px) is limited to the height of one
line of the thought text, so it does not add height below a one-line thought.

## Typography hierarchy

| Element | Font | Size | Weight |
| --- | --- | --- | --- |
| "My questions" page heading | Libre Baskerville | 28px | 700 |
| "Quick capture", "Saved questions" and "Saved thoughts" section headings | Libre Baskerville | 24px (`--type-section`) | 700 |
| "New question" and "Quick thought" card titles | Libre Baskerville | 20px (`--type-card-title`) | 700 |
| Saved-record tabs | Inter | 18px; record count 15px | 600 |
| Navigation labels | Inter | 22px | 600 |

Colours and the remaining settings are in `docs/design/typography.md` and
`docs/design/colour-palette.md`.

### Approved design values

The approved layout and type values (FE-VISUAL.3) are fixed CSS custom
properties on `.app` in `playground/src/styles.css`: mascot 171px, wordmark
40px, 700, letter spacing 1px, mascot–wordmark gap 5px, sidebar 264px, page
heading 28px, thought and question text 17px, card padding 20px, card gap
16px, navigation 22px, 600, vertical padding 10px and item gap 6px.

The temporary Design controls panel, its `?design-controls` URL switch and its
settings module were removed on 6 December 2026. The values above are the
ones the panel applied by default, so the page looks the same.
`playground/design-baseline-v1.json` remains as the record of the FE-VISUAL.3
baseline; nothing reads it.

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
The height left for the cards depends on the illustration above them (see
"Thinking-retriever illustration").

Measured on 6 December 2026 with a 15px page scrollbar, rounded to whole
pixels. Without a scrollbar the width share is slightly larger (for example,
302px cards and 58px gutters at 1440 × 900).

| Window | Card size | Gutters | Illustration height |
| --- | --- | --- | --- |
| 1280 × 720 | 272px | 51px | Not shown |
| 1366 × 657 | 247px | 54px | Not shown |
| 1366 × 768 | 272px | 54px | 111px |
| 1440 × 900 | 299px | 57px | 167px |
| 1536 × 864 | 293px | 61px | 153px |
| 1680 × 1050 | 338px | 67px | 240px |
| 1920 × 1080 | 342px | 76px | 247px |
| 2560 × 1440 | 440px | 214px | 265px |

### Short viewports

When the cards would be smaller than 220px, the workspace keeps that minimum
and scrolls on its own (`overflow-y: auto`) instead of clipping controls. Its
scrollbar then takes about 15px, so the cards measure about 205px, for
example at 1440 × 600 and 1440 × 420.

### Thinking-retriever illustration

A decorative illustration of a golden retriever thinking of a stick sits on
the New question card, to the right of the "Quick capture" heading. It is
`aria-hidden` and carries no function.

- **Placement:** the paws are 2px above the card's top border and the dog's
  right edge is level with the card's right edge. The "Quick capture" heading
  is centred on the dog's middle, at chest level, and its text stays clear of
  the dog.
- **Proportions:** the image keeps its natural aspect ratio. The box is the
  visible drawing (alpha above 8 of 255), so only the transparent 6–7px
  margins of the source fall outside it.
- **Size:** in the three-column layout the reference size is the smallest of
  308px, what fits beside the heading at the column's width share, and what
  fits when the cards are limited by the window height. Below a reference
  size of 110px the illustration is not shown and the workspace geometry is
  exactly as without it. The formulas are documented in `styles.css` at
  `.app` and `.quick-capture__illustration`.

#### Asset and provenance

| Property | Value |
| --- | --- |
| Path | `assets/brand/illustrations/thinking-retriever.png` |
| Format | PNG, 8-bit palette with transparency |
| Dimensions | 920 × 1024 px; visible drawing 908 × 1010 px (x 6–913, y 7–1016) |
| File size | 256,002 bytes |
| SHA-256 | `ff7dea49e60dae3f59ff15ae77c55b66dadbfe7a0980db659327ad4d080dbec2` |
| Runtime usage | Imported by `playground/src/QuickCapture.tsx`; Vite copies it to the build output with a content hash. Not used elsewhere. |

The original thinking-retriever concept and illustration were created using
OpenAI Image Generation under Mariia Lagutina's creative direction. An earlier
version of the illustration was horizontally mirrored. The owner then supplied
a revised image with cream-golden fur and a turquoise collar; this is the
asset above. It belongs to the same visual character family as the FREDL
mascot, but it is a separate drawing and is not derived from the mascot's
pixels. The exact pipeline that produced the latest image is not established.

The file is used as supplied: it is not optimised, recoloured or redrawn.
The illustration is decorative. It does not implement the golden retriever
helper, which remains a prototype hypothesis.

### Breakpoints

| Viewport width | Layout |
| --- | --- |
| 1240px and wider | Three columns; persistent Quick capture workspace |
| 880–1239px | One content column. Quick capture moves above Thought of the Day as a row of two square cards; it is not sticky. `--zone-gap` is `clamp(24px, 4cqw, 48px)`. The illustration has a fixed reference size of 165px and sits on the New question card. |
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
  writing your question..." or "Write down your thoughts...".
- **Expansion control:** a 30px button in the editor's bottom-right corner,
  with an 18px expand icon.
- **Actions:** a microphone and a save control, each 44 × 36px with a 24px
  outline icon in Deep Mineral Green `#215F55`. They are centred as one
  108px group with a 20px gap, 8px below the editor.

The icons in the card headers are the owner-supplied SVG drawings of a
question mark in a curly thought cloud ("New question") and a notebook
("Quick thought"), drawn in `#215F55` with a 3.5px stroke in an 80 × 80 view
box. They are decorative (`aria-hidden`).

Enabled controls get a subtle hover background (`#215F55` at 10%) and a 2px
`#215F55` focus outline. Unavailable controls use `aria-disabled="true"`, stay
focusable with a tooltip that explains why, are shown at 45% opacity and never
run their action.

### Expanded editors

- **New question:** a modal dialog with Question (required), Original
  language (English by default; English, Russian, German, French, Spanish or
  Italian) and Why now? (optional). Pressing Enter in the compact editor
  (without Shift) opens this dialog.
- **New thought:** a modal dialog with Thought (required) and Original
  language.

Cancel or Escape closes a dialog and keeps the draft in its card. The compact
and expanded editors of a card share one draft, so text moves between them
verbatim. A saved record appears in its list only after it has been stored;
the draft is then cleared. If saving fails, the dialog stays open with the
draft and the error. When a dialog closes (Cancel, Escape or a save), focus
returns to the control that opened it: the expand button, the compact editor
after Enter, or the save button after a failed save from the card.

The same dialogs, titled "Edit question" and "Edit thought" with a "Save
changes" button, edit a saved record (see "Saved-record card actions"). An
edit has its own draft and never changes the Quick capture drafts.

Each text field of the expanded editors (Question, Why now? and Thought) has its
own microphone control inside the field's lower-right corner: the same 24px
microphone icon as the compact cards, in Deep Mineral Green `#215F55`, in a
32px control with no background, border or shadow, 18px from the right edge
(clear of the resize handle and the scrollbar) and 8px from the bottom. The
field reserves 60px of right padding, so text never runs under the control.
The controls are unavailable (see above) and request no microphone access.

## Saved records

The user's own records are shown in two categories, "Saved questions" and
"Saved thoughts", newest first. Both use the same card: the current wording
(the corrected text when one exists), for a question its latest "Why now?"
reason, and the date the original wording was saved. Editing does not change
that date. Cards alternate the Eucalyptus and Ocean palettes within each list.
Each category has its own empty-state message and its own error message when
its stored data cannot be read.

### Layout: stacked or tabs

- While each category holds at most five records, the two sections are
  stacked: "Saved questions", then "Saved thoughts".
- As soon as either category holds more than five, the area switches to one
  tab list with "Saved questions" and "Saved thoughts", each with its record
  count, and shows one category at a time. Saving from Quick capture selects
  the tab of the saved record.
- Tab mode is remembered: it stays after deletions bring both categories back
  to five or fewer, and after a reload. The preference is stored separately
  from the records, in `localStorage` under
  `fredl.my-questions.saved-records-layout` (value `tabs`). If it cannot be
  stored, tab mode still applies until the page is reloaded.
- Tabs use Inter 18px, 600. The selected tab is Oxford Blue `#163B60` with a
  3px Deep Mineral Green `#215F55` underline; the other is the muted Oxford
  Blue of inactive navigation. There is no background, border or shadow.
- Keyboard: the tab list follows the tabs pattern with automatic activation.
  The arrow keys move to the other tab and wrap around; Home and End go to the
  first and last tab. Only the selected tab is in the tab order.

### Card actions

Each card has a 32px actions button with three vertical dots in Deep Mineral
Green `#215F55` in its upper-right corner, 8px from the right edge and centred
on the first line of the text. It has no background, border or shadow at
rest; hover and the open state use the `#215F55` 10% background of the Quick
capture controls. The text reserves 36px on the right, so the button never
overlaps it.

- **Menu:** "Edit question" or "Edit thought" with a pencil icon, and
  "Delete question" or "Delete thought" with a trash icon, on a Warm Ivory
  surface with a 1px `#C9CFC5` border and no shadow. Keyboard: Enter, Space
  or the arrow keys open it and focus the first item; the arrow keys, Home and
  End move between items; Escape closes it and returns focus to the button;
  Tab, a click outside or moving focus away closes it. The button is
  described by the record text for screen readers.
- **Edit:** opens the expanded editor with the current wording, its language
  and, for a question, the latest reason. Saving a changed wording or
  language appends a new version; the original wording and all earlier
  versions are kept. A changed reason is added as a new context record;
  clearing it removes nothing. When nothing has changed, nothing is written.
  Cancel, Escape and a save return focus to the actions button.
- **Delete:** a modal confirmation dialog, "Delete question?" or "Delete
  thought?", with the message "This question and its history will be
  permanently deleted." (or "This thought ...") and Cancel (initial focus)
  and Delete. Delete uses the
  existing error colour `#9B3B2F` with White text (6.86:1). Cancel or Escape
  changes nothing and returns focus to the actions button. After a deletion,
  focus moves to the start of that category: its heading, or its tab in tab
  mode.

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

## Hiding the navigation sidebar

*Founder decision, 8 December 2026; implemented in the playground.*

- The global navigation sidebar can be hidden and shown in every section.
  There is one sidebar and one preference: the choice applies to all
  sections, is kept while switching between them, and is remembered after a
  reload under the display-preference key
  `fredl.navigation.sidebar-collapsed`.
- The control is the one from Reading (`SidebarToggle`): a 32px button with
  the sidebar icon, white background and Warm Stone border, labelled
  "Hide navigation sidebar" / "Show navigation sidebar", with
  `aria-expanded` and `aria-controls` pointing at the sidebar.
- Every workspace places it immediately before its heading, 10px from it
  and centred on the heading line: Reading in its top bar, as before, and
  My questions and My library in their heading rows. It stays in place
  while the sidebar is hidden, so keyboard focus stays on it.
- While the sidebar is hidden, the content starts at the left page margin.
  In My questions the zone gaps are computed as if the sidebar were 0px
  wide.

The navigation lists My library, Search, Reading, My questions, Return later,
Archive and Reading stats. Only "My questions" exists. "Search" is reserved
for a future workspace for retrieving English-language scientific literature;
it is not connected to any retrieval and shows no results. A navigation
layout for mobile screens is deferred.

## Thought of the Day example

Thought of the Day is not implemented. Its card shows one synthetic example
with an "Example" label (Blue Violet `#62528F`, dashed border, uppercase), so
it is never mistaken for one of the user's own thoughts. Its source is
invented. The former "Synthetic examples" section of invented saved questions
was removed; the page shows no other synthetic records.

## Functional status

### Implemented in the playground

- Question capture through the validated application workflow
  (`playground/src/learningMemory/questionCapture.ts`). The text is stored
  verbatim; it is never trimmed, corrected or translated.
- Optional user-written context ("Why now?"), stored verbatim as a context
  entry. Nothing is stored when it is left blank.
- Thought capture (`playground/src/learningMemory/thoughtCapture.ts`): the
  text is stored verbatim with its original language and no source.
- Original language selection for questions and thoughts.
- Compact and expanded editors with a shared draft for each Quick capture
  card.
- Editing saved questions and thoughts
  (`playground/src/learningMemory/questionEditing.ts` and
  `thoughtCapture.ts`). Edits append versions and context records; the
  original wording and every earlier version are kept. An unchanged draft
  writes nothing and adds no version; a corrected text or translation of the
  current version is kept when its wording and language are unchanged.
- Permanent deletion of a saved question or thought after confirmation
  (`playground/src/learningMemory/questionDeletion.ts`, `thoughtCapture.ts`
  and `recordDeletion.ts`). The record is removed by its ID together with all
  its versions (and, for a question, its context records). Deletion is
  permanent removal, not archiving, and is separate from the future "No
  longer interested" status.
- Local persistence in the browser's `localStorage` in versioned storage
  formats, one key per category: `fredl.learning-memory.questions` and
  `fredl.learning-memory.thoughts`. The two are independent: unreadable data
  in one category disables saving in that category only.
- The stacked or tabbed saved-record layout, with the remembered tab
  preference (`playground/src/learningMemory/savedRecordsView.ts`).
- Restoration of saved records after a reload.
- Validation and error handling: blank text is rejected; every change reads
  the stored collection again first, so records saved elsewhere are kept;
  corrupted, unsupported or inaccessible stored data is reported and never
  overwritten; a record is shown, changed or removed only after the write has
  succeeded; on a failure the text stays in the form or the record is kept and
  the dialog shows the error; double submission is prevented.

### Not implemented

- Voice capture. All microphone controls (two in the compact cards, one in
  each field of the expanded editors) are unavailable and request no
  microphone access.
- Automatic correction and translation.
- Thought of the Day and adaptive resurfacing.
- Search and retrieval.
- Navigation between application sections. Only "My questions" exists; the
  other navigation items do nothing.
- Undoing a deletion, and any card action other than editing and deletion.
- A mobile layout and mobile navigation.

### Known limitations

- **Concurrent writes across tabs.** Each save reads the stored collection
  again and appends to it, so a question saved in another tab is kept. The
  read and the write are still two separate steps: if two tabs save at
  almost the same moment, the later write can replace the earlier one. Other
  open tabs do not refresh their list until they are reloaded. Deletion has
  the same limitation: a question saved in another tab at almost the same
  moment as a deletion can be lost, and a question deleted in one tab stays
  visible in another until it is reloaded. Deleting it there again changes
  nothing and refreshes that list. Thoughts and edits have the same
  limitation.
- Records are stored only in the current browser profile. There is no
  export, synchronisation or backup.
- Exact alignment of the first card with Thought of the Day assumes that the
  page header does not wrap, which holds in the three-column layout.
- On wide, tall screens the cards stop at 440px, which leaves a large margin
  below them (209px at 2560 × 1440).
