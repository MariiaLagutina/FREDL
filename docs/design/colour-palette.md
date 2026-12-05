# FREDL Colour Palette (Light Theme)

## Status

### Approved design decisions

- The light-theme core palette listed below is the final design selection.
- The Thought of the Day palette listed below is the final design selection
  for that component.
- The canonical mascot `assets/brand/mascot/FREDL_mascot_v1.png` is an approved
  brand asset.
- The original brand assets keep their own colours and are not changed.

### Implementation status

| Area | Status |
| --- | --- |
| Core palette | Approved. Not yet implemented in the frontend. |
| Thought of the Day palette | Approved. Thought of the Day itself is a concept that is not implemented. See `docs/product-direction.md`. |
| CSS, design tokens, components | Not created. |
| Mascot asset | Approved and stored in the repository. Not yet used by the frontend. |
| Dark theme | Not defined. |
| Typography | Selected. See `docs/design/typography.md`. |
| Semantic status colours (success, warning, error, info) | Not defined. They will be specified separately. |
| Active navigation, keyboard focus, link and boundary treatments | Not defined. See "Unresolved accessibility requirements". |

## Design principles

- The visual identity should be warm, calm, editorial and inspired by libraries.
- Use the solid HEX values listed here. They are authoritative. Do not derive
  them from HSL adjustments or opacity, and do not use runtime transparency
  for card backgrounds.
- Regular cards are sage. The Thought of the Day card is warm coral, so the two
  are distinguishable.
- Deep Mineral Green is the functional accent for actions, links and source
  labels. It is not used inside the Thought of the Day card.
- Warm Coral `#E47D5A` is kept as the original brand accent. It is decorative
  and is not used for text.
- The canonical mascot is used without modification, and only on light
  surfaces.

## Core palette

| Role | Name | HEX | RGB |
| --- | --- | --- | --- |
| Application background | Warm Ivory | `#FAF6EC` | 250, 246, 236 |
| Regular cards and sidebar | Pale Sage | `#E5EBE2` | 229, 235, 226 |
| Headings and primary text | Oxford Blue | `#163B60` | 22, 59, 96 |
| Primary actions, links and source labels | Deep Mineral Green | `#215F55` | 33, 95, 85 |
| Decorative card stripe | Sage Accent | `#528278` | 82, 130, 120 |
| Selected navigation background | Soft Sage | `#DDEBE7` | 221, 235, 231 |
| Secondary text | Muted Grey | `#666865` | 102, 104, 101 |
| Borders and dividers | Warm Stone | `#D7D0C3` | 215, 208, 195 |
| Button text | White | `#FFFFFF` | 255, 255, 255 |
| Original brand accent | Warm Coral | `#E47D5A` | 228, 125, 90 |

## Thought of the Day palette

This component has its own colour roles. It does not use Deep Mineral Green.

| Role | HEX | RGB |
| --- | --- | --- |
| Card background | `#F8E8DE` | 248, 232, 222 |
| Heading | `#B33614` | 179, 54, 20 |
| Decorative quotation mark | `#B33614` | 179, 54, 20 |
| Return link | `#B33614` | 179, 54, 20 |
| Thought text | `#163B60` | 22, 59, 96 |
| Source metadata | `#666865` | 102, 104, 101 |
| Card border | `#E8D0C4` | 232, 208, 196 |

## Brand assets

| Asset | Path | Status |
| --- | --- | --- |
| Original brand lockup | `assets/brand/original/FREDL_brand_lockup_v1.png` | Original source asset, preserved byte for byte |
| Canonical mascot | `assets/brand/mascot/FREDL_mascot_v1.png` | Approved brand asset, derived from the lockup without modification of mascot pixels |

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
result.

Thresholds (WCAG 2.1 / 2.2, level AA):

| Category | Minimum |
| --- | --- |
| Normal text (1.4.3) | 4.5:1 |
| Large text: at least 24 px regular, or at least 18.66 px bold (1.4.3) | 3:1 |
| User-interface components and meaningful graphics (1.4.11) | 3:1 against adjacent colours |
| Purely decorative elements | No requirement |

### Text

| Foreground | Background | Ratio | Normal text | Large text |
| --- | --- | --- | --- | --- |
| Oxford Blue `#163B60` | Warm Ivory `#FAF6EC` | 10.64 | Pass | Pass |
| Oxford Blue `#163B60` | Pale Sage `#E5EBE2` | 9.47 | Pass | Pass |
| Oxford Blue `#163B60` | Soft Sage `#DDEBE7` | 9.36 | Pass | Pass |
| Oxford Blue `#163B60` | ToTD card `#F8E8DE` | 9.62 | Pass | Pass |
| Muted Grey `#666865` | Warm Ivory `#FAF6EC` | 5.21 | Pass | Pass |
| Muted Grey `#666865` | Pale Sage `#E5EBE2` | 4.64 | Pass | Pass |
| Muted Grey `#666865` | Soft Sage `#DDEBE7` | 4.58 | Pass | Pass |
| Muted Grey `#666865` | ToTD card `#F8E8DE` | 4.71 | Pass | Pass |
| ToTD heading `#B33614` | ToTD card `#F8E8DE` | 5.09 | Pass | Pass |

### Links, labels and buttons

| Foreground | Background | Ratio | Result |
| --- | --- | --- | --- |
| Deep Mineral Green `#215F55` | Warm Ivory `#FAF6EC` | 6.87 | Pass, normal text |
| Deep Mineral Green `#215F55` | Pale Sage `#E5EBE2` | 6.11 | Pass, normal text |
| Deep Mineral Green `#215F55` | Soft Sage `#DDEBE7` | 6.04 | Pass, normal text |
| White `#FFFFFF` | Deep Mineral Green button `#215F55` | 7.41 | Pass, normal text |
| Deep Mineral Green button `#215F55` | Warm Ivory `#FAF6EC` | 6.87 | Pass, component boundary |
| Deep Mineral Green button `#215F55` | Pale Sage `#E5EBE2` | 6.11 | Pass, component boundary |
| ToTD return link `#B33614` | ToTD card `#F8E8DE` | 5.09 | Pass, normal text |

### Distinguishing links from adjacent text (1.4.1)

When colour alone separates a link from surrounding text, the two colours need
at least 3:1 contrast with each other. None of these pairs reaches it.

| Link colour | Adjacent text | Ratio | Result |
| --- | --- | --- | --- |
| Deep Mineral Green `#215F55` | Oxford Blue `#163B60` | 1.55 | **Fail** as a colour-only cue |
| Deep Mineral Green `#215F55` | Muted Grey `#666865` | 1.32 | **Fail** as a colour-only cue |
| ToTD return link `#B33614` | Oxford Blue `#163B60` | 1.89 | **Fail** as a colour-only cue |

### Surfaces, states and boundaries

| Element | Against | Ratio | Assessment |
| --- | --- | --- | --- |
| Selected navigation `#DDEBE7` | Sidebar `#E5EBE2` | 1.01 | **Fails** if the background is the only selected-state indicator. The two colours are almost indistinguishable. |
| Selected navigation `#DDEBE7` | Warm Ivory `#FAF6EC` | 1.14 | Same concern |
| Pale Sage card `#E5EBE2` | Warm Ivory `#FAF6EC` | 1.12 | Acceptable for visual grouping. **Fails** if the fill is the only boundary of an interactive card. |
| ToTD card `#F8E8DE` | Warm Ivory `#FAF6EC` | 1.11 | Same as above |
| Warm Stone border `#D7D0C3` | Warm Ivory `#FAF6EC` | 1.42 | Acceptable for decorative dividers. **Fails** as the boundary of an input or control. |
| Warm Stone border `#D7D0C3` | Pale Sage `#E5EBE2` | 1.26 | Same as above |
| ToTD border `#E8D0C4` | Warm Ivory `#FAF6EC` | 1.37 | Decorative only |
| ToTD border `#E8D0C4` | ToTD card `#F8E8DE` | 1.23 | Decorative only |

### Decorative and graphic elements

| Element | Against | Ratio | Assessment |
| --- | --- | --- | --- |
| Sage Accent stripe `#528278` | Pale Sage `#E5EBE2` | 3.59 | Decorative. It would also meet 3:1 if it carried meaning. |
| Sage Accent stripe `#528278` | Warm Ivory `#FAF6EC` | 4.03 | Same as above |
| ToTD quotation mark `#B33614` | ToTD card `#F8E8DE` | 5.09 | Decorative |
| Warm Coral `#E47D5A` | Warm Ivory `#FAF6EC` | 2.64 | Decorative only |
| Warm Coral `#E47D5A` | Pale Sage `#E5EBE2` | 2.35 | Decorative only |
| Warm Coral `#E47D5A` | ToTD card `#F8E8DE` | 2.38 | Decorative only |

Warm Coral does not reach 3:1 on any selected surface. Do not use it for text,
icons that carry meaning, or control boundaries.

Sage Accent is not a text or button colour. White text on it would be 4.35,
which fails for normal text.

### Summary

All selected text, link, label and button colour pairs meet WCAG AA on their
intended surfaces. The remaining issues concern states and boundaries, not the
selected colours.

## Unresolved accessibility requirements

These must be resolved before the frontend implements the affected elements.
They require design decisions, not colour changes.

1. **Active navigation.** The contrast between Soft Sage and Pale Sage is 1.01.
   The selected item needs a non-colour or higher-contrast indicator, such as
   a bar, a weight change or an icon, with at least 3:1 against the adjacent
   colours.
2. **Keyboard focus.** The visible focus indicator is not defined. It must
   reach at least 3:1 against the adjacent colours on every surface where
   focus can appear.
3. **Link underlining.** Links inside body text, including the Thought of the
   Day return link, cannot be distinguished from adjacent text by colour alone
   (1.32–1.89). They need an underline or another non-colour cue.
4. **Interactive boundaries.** Warm Stone borders (1.26–1.42) and card fills
   (1.11–1.12) stay below 3:1. Inputs, interactive cards and other controls
   need a boundary or another cue that reaches 3:1.

## Open items

- Dark-theme palette.
- Remaining type scale.
- Semantic status colours.
- Treatments for the four unresolved accessibility requirements above.
