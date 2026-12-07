# FREDL Colour Palette (Light Theme)

## Status

### Approved design decisions

- The light-theme core palette listed below is the final design selection.
- The FE-CORE.5 navigation states (December 2026) are approved: muted and
  full Oxford Blue text with paw-print indicators. They replace the hover
  outline and enlargement of FE-VISUAL.5a, which are kept for reference in
  "Superseded treatments". The page layout and Quick capture cards are
  described in `docs/design/my-questions-page.md`.
- The December 2026 content colour revision (FE-VISUAL.5a–5c) is approved.
  It defines the sidebar navigation states, the heading colour hierarchy, the
  Blue Violet Thought of the Day palette, the alternating Eucalyptus and Ocean
  question cards, and a dedicated card metadata colour.
- The Blue Violet Thought of the Day palette replaces the earlier coral
  treatment of that component. The superseded values are kept for reference
  in "Superseded treatments".
- Warm Coral `#E47D5A` remains the original brand accent. Only its derived
  coral Thought of the Day treatment is superseded.
- The canonical mascot `assets/brand/mascot/FREDL_mascot_v1.png` is an approved
  brand asset.
- The original brand assets keep their own colours and are not changed.

### Implementation status

The visual playground (`playground/`, see PD-011 in
`docs/product-decisions.md`) is a design evaluation tool with synthetic data.
It is not the production frontend. Using a colour in the playground is not
evidence that the corresponding product feature exists.

| Area | Status |
| --- | --- |
| Core palette and content colour revision | Approved. Implemented in the visual playground (`playground/src/styles.css`). Not implemented in a production frontend. |
| Navigation states and Quick capture cards (FE-CORE.5) | Approved. Implemented in the visual playground. |
| Thought of the Day palette | Approved and shown in the visual playground. Thought of the Day itself is a concept that is not implemented. See `docs/product-direction.md`. |
| Production CSS, design tokens, components | Not created. The playground CSS variables are not production design tokens. |
| Mascot asset | Approved and stored in the repository. Used by the visual playground only. |
| Dark theme | Not defined. |
| Typography | Selected. See `docs/design/typography.md`. |
| Semantic status colours (success, warning, error, info) | Not defined. They will be specified separately. |
| Keyboard focus, link and boundary treatments | Not defined as design decisions. See "Unresolved accessibility requirements". |

## Design principles

- The visual identity should be warm, calm, editorial and inspired by libraries.
- Use the solid HEX values listed here. They are authoritative. Do not use
  runtime transparency for card backgrounds. The only derived colours are the
  inactive navigation text and the unselected saved-record tab, each defined
  as a fixed mix of two palette colours (see "Sidebar navigation states" and
  "Saved-record tabs").
- Saved-question and saved-thought cards alternate Eucalyptus and Ocean. The
  Thought of the Day card is Blue Violet, so it stays distinguishable from
  both.
- Card colours do not carry meaning. See "Saved-question cards".
- Deep Mineral Green is the functional accent for primary actions and the
  Quick capture icons and controls. Source labels use the colour of their card.
  Deep Mineral Green is not used inside the Thought of the Day card.
- Warm Coral `#E47D5A` is kept as the original brand accent. It is decorative
  and is not used for text.
- The canonical mascot is used without modification, and only on light
  surfaces.

## Core palette

| Role | Name | HEX | RGB |
| --- | --- | --- | --- |
| Application background | Warm Ivory | `#FAF6EC` | 250, 246, 236 |
| Sidebar background | Pale Sage | `#E5EBE2` | 229, 235, 226 |
| Headings, primary text, active navigation | Oxford Blue | `#163B60` | 22, 59, 96 |
| Primary actions, Quick capture icons and navigation paw prints | Deep Mineral Green | `#215F55` | 33, 95, 85 |
| Secondary text outside saved-question cards | Muted Grey | `#666865` | 102, 104, 101 |
| Borders and dividers | Warm Stone | `#D7D0C3` | 215, 208, 195 |
| Button text | White | `#FFFFFF` | 255, 255, 255 |
| Original brand accent | Warm Coral | `#E47D5A` | 228, 125, 90 |

Sage Accent `#528278` and Soft Sage `#DDEBE7` are no longer used by the
current styles. See "Superseded treatments".

## Heading and action hierarchy

| Element | Colour | HEX |
| --- | --- | --- |
| "My questions" page heading | Oxford Blue | `#163B60` |
| "Saved questions", "Saved thoughts" and "Quick capture" section headings | Oxford Blue | `#163B60` |
| "New question" and "Quick thought" card titles | Oxford Blue | `#163B60` |
| Primary button background ("Save question" in the expanded editor) | Deep Mineral Green | `#215F55` |
| Primary button text | White | `#FFFFFF` |
| Quick capture icons and controls | Deep Mineral Green | `#215F55` |

All headings use Oxford Blue. Deep Mineral Green is reserved for primary
actions and the Quick capture icons and controls. The "Saved questions" heading was Deep Mineral Green before the
FE-VISUAL.5 revision. The former "New question" button in the Saved questions
header is replaced by the "New question" card in Quick capture.

### Quick capture cards

| Element | Colour | HEX |
| --- | --- | --- |
| Card background | Pale Sage | `#E5EBE2` |
| Card and editor border | Quick capture border | `#C9CFC5` |
| Compact editor background | Warm Ivory | `#FAF6EC` |
| Editor text | Oxford Blue | `#163B60` |
| Placeholder text | Muted Grey | `#666865` |
| Control hover background | Deep Mineral Green at 10% | — |

The Quick capture border `#C9CFC5` is darker than Warm Stone, so the card
edge stays visible on Warm Ivory. Unavailable controls are shown at 45%
opacity.

## Sidebar navigation states

The sidebar background is Pale Sage `#E5EBE2`. No navigation state uses a
background highlight, a container border, a text shadow, a white outline or a
vertical bar.

| State | Text colour | Indicator |
| --- | --- | --- |
| Inactive | Oxford Blue mixed 80% with 20% Pale Sage, approximately `#3F5E7A` (63.4, 94.2, 122.0) | None |
| Hover on an inactive item | Oxford Blue `#163B60` | Two small paw prints, Deep Mineral Green `#215F55` |
| Active (`aria-current="page"`) | Oxford Blue `#163B60` | One large paw print, Deep Mineral Green `#215F55` |
| Active and hovered | Oxford Blue `#163B60` | One large paw print |

Implementation in the visual playground:

- The inactive colour is computed as
  `color-mix(in srgb, #163B60 80%, #E5EBE2)`. `#3F5E7A` is its nearest HEX value
  and is used for the contrast figures below.
- The text size and weight are the same in every state. There is no text
  enlargement.
- The paw prints are decorative (`aria-hidden`); their sizes and positions
  are in `docs/design/my-questions-page.md`.
- The colour transition (120ms) runs only when the user has not requested
  reduced motion.
- Keyboard focus uses the browser's default focus indicator.

## Thought of the Day palette: Blue Violet

This component has its own colour roles. It does not use Deep Mineral Green.

| Role | HEX | RGB |
| --- | --- | --- |
| Card background | `#E9E7F5` | 233, 231, 245 |
| Heading | `#62528F` | 98, 82, 143 |
| Decorative quotation mark | `#62528F` | 98, 82, 143 |
| Return link | `#62528F` | 98, 82, 143 |
| "Example" label text and dashed border | `#62528F` | 98, 82, 143 |
| Thought text | `#163B60` | 22, 59, 96 |
| Source metadata | `#666865` | 102, 104, 101 |
| Card border | `#D7D2E8` | 215, 210, 232 |

## Saved-question cards: Eucalyptus and Ocean

Cards alternate throughout each saved-record list, "Saved questions" and
"Saved thoughts" separately: odd-numbered cards are Eucalyptus and
even-numbered cards are Ocean, counted in list order.

| Role | Eucalyptus (odd) | Ocean (even) |
| --- | --- | --- |
| Card background | `#D3E3DE` (211, 227, 222) | `#D4E1E8` (212, 225, 232) |
| Source label | `#306B57` (48, 107, 87) | `#345F74` (52, 95, 116) |
| Decorative left stripe | `#6C9B8B` (108, 155, 139) | `#6C8D9D` (108, 141, 157) |
| Question text | `#163B60` (22, 59, 96) | `#163B60` (22, 59, 96) |
| Metadata | `#5F615E` (95, 97, 94) | `#5F615E` (95, 97, 94) |

The alternation exists only to separate neighbouring cards visually. It does not
encode a question's status, source, topic, priority, age or any other meaning.
A card's colour follows only its position in the list and changes when the list
order changes. Do not use these colours to communicate state.

### Card metadata colour

Card metadata uses a dedicated colour, `#5F615E`, instead of Muted Grey
`#666865`. Muted Grey falls below 4.5:1 on both card backgrounds (4.24 on
Eucalyptus, 4.22 on Ocean). Muted Grey remains the secondary text colour
elsewhere, including the Thought of the Day metadata.

The Eucalyptus source label was darkened from `#34745F` to `#306B57` for the
same reason (4.15 → 4.70).

## Saved-record tabs

When either category holds more than five records, "Saved questions" and
"Saved thoughts" become two tabs on Warm Ivory `#FAF6EC`. There is no
background, border or shadow.

| Element | Colour | Contrast on Warm Ivory |
| --- | --- | --- |
| Selected tab and hovered tab text | Oxford Blue `#163B60` | 10.64 |
| Unselected tab text | Oxford Blue mixed 80% with 20% Warm Ivory, approximately `#44607C` (67.6, 96.4, 124.0) | 6.06 |
| Selected tab underline (3px) | Deep Mineral Green `#215F55` | 6.87 |
| Record count | Muted Grey `#666865` | 5.21 |
| Keyboard focus outline (2px) | Deep Mineral Green `#215F55` | 6.87 |

The unselected colour is computed as
`color-mix(in srgb, #163B60 80%, #FAF6EC)`; `#44607C` is its nearest HEX
value. All tab text passes 4.5:1.

## Brand assets

| Asset | Path | Status |
| --- | --- | --- |
| Original brand lockup | `assets/brand/original/FREDL_brand_lockup_v1.png` | Original source asset, preserved byte for byte |
| Canonical mascot | `assets/brand/mascot/FREDL_mascot_v1.png` | Approved brand asset, derived from the lockup without modification of mascot pixels |
| Thinking-retriever illustration | `assets/brand/illustrations/thinking-retriever.png` | Decorative illustration for Quick capture, used as supplied. A separate drawing in the mascot's visual character family, not derived from the mascot's pixels. Provenance in `docs/design/my-questions-page.md`. |

Mascot usage rules:

- Do not recolour, redraw, regenerate or crop the mascot file.
- Place it on Warm Ivory, Pale Sage or another light surface.
- Do not place it directly on a dark background. Its lower body fades into
  transparency and looks grey and mottled on dark colours.

The approval covers the image asset only. Any helper behaviour built around the
mascot, such as an icon, animation or feedback controls, remains a product
hypothesis and is not implemented.

## Accessibility review

### Method

The contrast ratio is calculated as `(L1 + 0.05) / (L2 + 0.05)`, where L1 is
the relative luminance of the lighter colour and L2 that of the darker colour.
Relative luminance uses the sRGB linearisation defined in WCAG 2.x. Values are
rounded to two decimals. A rounded value does not change any pass or fail
result. The computed colours of the current revision were checked in the
visual playground in Chrome against the HEX values below.

Thresholds (WCAG 2.1 / 2.2, level AA):

| Category | Minimum |
| --- | --- |
| Normal text (1.4.3) | 4.5:1 |
| Large text: at least 24 px regular, or at least 18.66 px bold (1.4.3) | 3:1 |
| User-interface components and meaningful graphics (1.4.11) | 3:1 against adjacent colours |
| Purely decorative elements | No requirement |

### Page and sidebar text

| Foreground | Background | Ratio | Result |
| --- | --- | --- | --- |
| Oxford Blue `#163B60` (headings) | Warm Ivory `#FAF6EC` | 10.64 | Pass, normal text |
| Muted Grey `#666865` (secondary text, such as the empty-state message) | Warm Ivory `#FAF6EC` | 5.21 | Pass, normal text |
| Oxford Blue `#163B60` (active and hover navigation) | Pale Sage `#E5EBE2` | 9.47 | Pass, normal text |
| Inactive navigation `#3F5E7A` | Pale Sage `#E5EBE2` | 5.60 | Pass, normal text |
| Card titles Oxford Blue `#163B60` | Pale Sage `#E5EBE2` | 9.47 | Pass, normal text |
| Editor text Oxford Blue `#163B60` | Warm Ivory `#FAF6EC` | 10.64 | Pass, normal text |
| Placeholder Muted Grey `#666865` | Warm Ivory `#FAF6EC` | 5.21 | Pass, normal text |

### Quick capture icons and controls

| Element | Against | Ratio | Result |
| --- | --- | --- | --- |
| Deep Mineral Green `#215F55` icons and controls | Pale Sage `#E5EBE2` | 6.11 | Pass, non-text (3:1) |
| Deep Mineral Green `#215F55` expand control | Warm Ivory `#FAF6EC` | 6.87 | Pass, non-text (3:1) |
| Navigation paw print `#215F55` | Pale Sage `#E5EBE2` | 6.11 | Pass, non-text (3:1) |

### Buttons

| Foreground | Background | Ratio | Result |
| --- | --- | --- | --- |
| White `#FFFFFF` | Deep Mineral Green button `#215F55` | 7.41 | Pass, normal text |
| Deep Mineral Green button `#215F55` | Warm Ivory `#FAF6EC` | 6.87 | Pass, component boundary |

### Thought of the Day

| Foreground | Background | Ratio | Result |
| --- | --- | --- | --- |
| Thought text `#163B60` | `#E9E7F5` | 9.41 | Pass, normal text |
| Heading `#62528F` | `#E9E7F5` | 5.51 | Pass, normal text |
| Return link `#62528F` | `#E9E7F5` | 5.51 | Pass, normal text |
| Metadata `#666865` | `#E9E7F5` | 4.61 | Pass, normal text |

### Saved-question cards

| Foreground | Eucalyptus `#D3E3DE` | Ocean `#D4E1E8` | Result |
| --- | --- | --- | --- |
| Question text `#163B60` | 8.65 | 8.60 | Pass, normal text |
| Eucalyptus source label `#306B57` | 4.70 | — | Pass, normal text |
| Ocean source label `#345F74` | — | 5.18 | Pass, normal text |
| Card metadata `#5F615E` | 4.71 | 4.69 | Pass, normal text |

The Eucalyptus source label and the card metadata pass with a small margin.
Do not lighten them, or darken the card backgrounds, without a new check.

### Distinguishing states and links by colour (1.4.1)

When colour alone separates a link or state from adjacent text, the two colours
need at least 3:1 contrast with each other.

| Colour | Adjacent colour | Ratio | Result |
| --- | --- | --- | --- |
| Active navigation `#163B60` | Inactive navigation `#3F5E7A` | 1.69 | **Fail** as a colour-only cue |
| ToTD return link `#62528F` | Thought text `#163B60` | 1.71 | **Fail** as a colour-only cue |
| ToTD return link `#62528F` | Metadata `#666865` | 1.20 | **Fail** as a colour-only cue |

The return link is currently underlined by the browser default, which is a
non-colour cue. Since FE-CORE.5 the active navigation item also has a
non-colour cue: its large paw print (6.11 against the sidebar).

### Surfaces and boundaries

| Element | Against | Ratio | Assessment |
| --- | --- | --- | --- |
| Eucalyptus card `#D3E3DE` | Warm Ivory `#FAF6EC` | 1.23 | Acceptable for visual grouping. **Fails** if the fill is the only boundary of an interactive card. |
| Ocean card `#D4E1E8` | Warm Ivory `#FAF6EC` | 1.24 | Same as above |
| Eucalyptus card `#D3E3DE` | Ocean card `#D4E1E8` | 1.00 | The two differ in hue only. Acceptable, because the alternation carries no meaning. |
| ToTD card `#E9E7F5` | Warm Ivory `#FAF6EC` | 1.13 | Acceptable for visual grouping |
| ToTD border `#D7D2E8` | Warm Ivory `#FAF6EC` | 1.36 | Decorative only |
| ToTD border `#D7D2E8` | ToTD card `#E9E7F5` | 1.21 | Decorative only |
| Warm Stone border `#D7D0C3` | Warm Ivory `#FAF6EC` | 1.42 | Acceptable for decorative dividers. **Fails** as the boundary of an input or control. |
| Warm Stone border `#D7D0C3` | Pale Sage `#E5EBE2` | 1.26 | Same as above |
| Quick capture border `#C9CFC5` | Warm Ivory `#FAF6EC` | 1.47 | **Fails** as the only boundary of the compact editor |
| Quick capture border `#C9CFC5` | Pale Sage `#E5EBE2` | 1.31 | Same as above |

### Decorative elements (exempt)

These elements carry no information, so the 3:1 requirement of 1.4.11 does not
apply. They must stay decorative.

| Element | Against | Ratio | Assessment |
| --- | --- | --- | --- |
| Eucalyptus stripe `#6C9B8B` | Eucalyptus card `#D3E3DE` | 2.36 | Decorative only |
| Eucalyptus stripe `#6C9B8B` | Warm Ivory `#FAF6EC` | 2.90 | Decorative only |
| Ocean stripe `#6C8D9D` | Ocean card `#D4E1E8` | 2.65 | Decorative only |
| Ocean stripe `#6C8D9D` | Warm Ivory `#FAF6EC` | 3.28 | Decorative only |
| ToTD quotation mark `#62528F` | ToTD card `#E9E7F5` | 5.51 | Decorative |
| Warm Coral `#E47D5A` | Warm Ivory `#FAF6EC` | 2.64 | Decorative only |
| Warm Coral `#E47D5A` | Pale Sage `#E5EBE2` | 2.35 | Decorative only |
| Warm Coral `#E47D5A` | ToTD card `#E9E7F5` | 2.33 | Decorative only |

The card stripes do not reach 3:1 against their cards. They must not be used
to indicate status or any other meaning. Warm Coral does not reach 3:1 on any
selected surface. Do not use it for text, icons that carry meaning, or control
boundaries.

### Summary

All current text, link, label and button colour pairs meet WCAG AA on their
intended surfaces. The remaining issues concern states and boundaries, not the
selected colours.

## Superseded treatments

These values were approved earlier and are no longer used by the current
styles. They are kept for reference only.

### Coral Thought of the Day treatment

Superseded by the Blue Violet palette. Warm Coral `#E47D5A` itself remains the
original brand accent.

| Role | HEX | RGB |
| --- | --- | --- |
| Card background | `#F8E8DE` | 248, 232, 222 |
| Heading, quotation mark, return link | `#B33614` | 179, 54, 20 |
| Thought text | `#163B60` | 22, 59, 96 |
| Source metadata | `#666865` | 102, 104, 101 |
| Card border | `#E8D0C4` | 232, 208, 196 |

### Sage cards and navigation highlight

| Former role | Name | HEX | Replaced by |
| --- | --- | --- | --- |
| Saved-question card background | Pale Sage | `#E5EBE2` | Eucalyptus and Ocean backgrounds. Pale Sage remains the sidebar background. |
| Decorative card stripe | Sage Accent | `#528278` | Eucalyptus and Ocean stripes |
| Card source label | Deep Mineral Green | `#215F55` | Eucalyptus and Ocean source labels |
| Card metadata | Muted Grey | `#666865` | Card metadata `#5F615E` |
| Selected navigation background | Soft Sage | `#DDEBE7` | Full Oxford Blue text without a background |
| "Saved questions" heading | Deep Mineral Green | `#215F55` | Oxford Blue `#163B60` |

### FE-VISUAL.5a navigation hover

Superseded by the FE-CORE.5 paw-print indicators. On hover, the label had a
1.2px White `#FFFFFF` outline outside each glyph (a 2.4px text stroke painted
beneath the fill) and was scaled to appear 2px larger. The active item had no
indicator other than its colour.

### Page header label and introduction

Removed from the page on 6 December 2026 (FE-CORE.5). The "Your learning
space" label above the page heading used Deep Mineral Green `#215F55` (6.87:1
on Warm Ivory). The introduction "A place for thoughts worth returning to."
used Muted Grey `#666865` (5.21:1 on Warm Ivory).

## Unresolved accessibility requirements

These must be resolved before a production frontend implements the affected
elements. They require design decisions, not colour changes.

1. **Active navigation.** *Addressed in the visual playground by FE-CORE.5:*
   the active item has a large paw print (6.11 against the sidebar) in
   addition to its text colour (1.69) and `aria-current`. Confirm this cue
   when the production frontend implements navigation.
2. **Keyboard focus.** The playground relies on the browser's default focus
   indicator. A designed indicator is not defined. It must reach at least 3:1
   against the adjacent colours on every surface where focus can appear.
3. **Link underlining.** Links inside body text, including the Thought of the
   Day return link, cannot be distinguished from adjacent text by colour alone
   (1.20–1.71). They need an underline or another non-colour cue. The
   playground keeps the browser default underline, but this is not yet a
   documented design decision.
4. **Interactive boundaries.** Warm Stone borders (1.26–1.42), the Quick
   capture border (1.31–1.47) and card fills (1.13–1.24) stay below 3:1. Inputs, interactive cards and other controls
   need a boundary or another cue that reaches 3:1.

## Open items

- Dark-theme palette.
- Remaining type scale.
- Semantic status colours.
- Treatments for the four unresolved accessibility requirements above.
