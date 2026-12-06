# FREDL Brand Lockup

## Status

| Area | Status |
| --- | --- |
| Vertical stacked composition | Approved design requirement |
| Mascot asset | Approved brand asset: `assets/brand/mascot/FREDL_mascot_v1.png` |
| Colours | Approved light-theme palette: `docs/design/colour-palette.md` |
| Sizes, spacing, typography, tagline, responsive layout | Open. Each needs explicit owner approval. |
| Visual playground implementation | Implemented. The playground sidebar renders the vertical stacked lockup with the canonical mascot (`playground/src/App.tsx`). The playground is not the production frontend (PD-011). |
| Production frontend implementation | Not started. No production component exists. |

## Approved requirements

1. The primary FREDL brand lockup uses a vertically stacked composition.
2. The original dog's head is placed above the FREDL wordmark.
3. The dog's head and the wordmark are both centred horizontally.
4. The dog's head is the primary visual identity of the application. It is not
   optional decoration and must not be omitted from the primary lockup.
5. The lockup uses the existing approved mascot asset.
6. The original illustration, its colours and its proportions are preserved.
7. The lockup uses the approved light-theme palette.

### Rejected alternatives

- A horizontal arrangement with the mascot beside the wordmark.
- A wordmark without the mascot.

## Composition

```text
        +-------------------+
        |                   |
        |   mascot asset    |   centred
        |                   |
        +-------------------+
              (spacing: open)
             F R E D L          centred wordmark
              (tagline: open)
```

The diagram shows only the order and alignment. It does not define sizes,
spacing or typography.

## Asset rules

| Asset | Path | SHA-256 |
| --- | --- | --- |
| Canonical mascot | `assets/brand/mascot/FREDL_mascot_v1.png` | `7dcdb90de407d4d547e64e35cf896e37e99368cb3bc94c5325f708990ef0cb2d` |
| Original horizontal lockup (source only) | `assets/brand/original/FREDL_brand_lockup_v1.png` | `70964203ffb0e9f5a427b15afe1ea78db030846889d948b08043c51f13985f56` |

- Use the canonical mascot file as it is. Do not redraw, recolour, crop or
  regenerate it.
- Scale the mascot only uniformly when it is displayed, so its proportions are
  preserved. The file itself is not resized.
- Place the lockup on a light surface from the approved palette, such as Warm
  Ivory `#FAF6EC`. Do not place the mascot directly on a dark background.
- The original horizontal lockup is a preserved source asset. Its
  side-by-side arrangement is not the primary lockup.

### Note on "dog's head"

The canonical mascot asset contains the dog's head and chest, a background
circle and two decorative arcs. These requirements use the asset as a whole.
Showing only the head would require a new crop. That is not part of this
specification and would need a separate owner decision.

## Wordmark colour

The wordmark colour must come from the approved palette. The exact colour is
part of the open typography decision. For reference, Oxford Blue `#163B60` is
the palette's heading colour, with a contrast ratio of 10.64 against Warm
Ivory. The original raster lockup uses a darker navy, which is not part of the
approved palette.

## Open design decisions

These decisions are not resolved in this document. Each requires explicit
owner approval before implementation.

| Decision | Open questions |
| --- | --- |
| Relative size of mascot and wordmark | The ratio between mascot height and wordmark cap height or width |
| Vertical spacing | The gap between the mascot and the wordmark, and the clear space around the lockup |
| Wordmark typography | Typeface, weight, letter spacing and case |
| Tagline | Whether a tagline appears. If it does, its text, position and style. |
| Responsive layout | Behaviour across viewport sizes and a compact mobile presentation, while the mascot is still not omitted |
