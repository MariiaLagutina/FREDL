# FREDL Typography

## Status

| Area | Status |
| --- | --- |
| Font families | Selected |
| Numerical settings (sizes, weights, spacing, line height) | Initial values for browser evaluation. Not final. |
| Wordmark size, weight and letter spacing | Open. To be decided after visual evaluation. |
| Colours | From the approved palette in `docs/design/colour-palette.md`, including its December 2026 content colour revision |
| Font hosting | Selected: Fontsource variable packages, hosted locally |
| Cyrillic fallback | Selected: Lora, used for Libre Baskerville |
| Licences, weights and character coverage | Verified. See "Font sources and coverage". |
| Public deployment | Blocked by the open licence questions in "Public deployment blockers" |
| Frontend implementation | Visual playground only: Libre Baskerville, Lora and Inter are installed through Fontsource and loaded there. Not implemented in a production frontend. |

## Selected font families

| Use | Font family |
| --- | --- |
| FREDL wordmark | Libre Baskerville |
| Page and section headings | Libre Baskerville |
| Thoughts and saved questions | Lora |
| Navigation, buttons, labels and metadata | Inter |

### Cyrillic fallback

Libre Baskerville contains no Cyrillic glyphs. Lora is the selected fallback,
so the font stack for the wordmark and headings is Libre Baskerville first,
then Lora. Cyrillic text in these places is set in Lora.

## Font sources and coverage

Licences, axes and coverage were verified against the font files and the
`METADATA.pb` and `OFL.txt` files of each family in the `google/fonts`
repository. Character coverage was read from the `cmap` table of each font.

| | Libre Baskerville | Lora | Inter |
| --- | --- | --- | --- |
| Licence | SIL Open Font License 1.1 | SIL Open Font License 1.1 | SIL Open Font License 1.1 |
| Reserved Font Name | Yes: "Libre Baskerville" | Yes: "Lora" | No |
| Upstream source | impallari/Libre-Baskerville | googlefonts/Lora-Cyrillic | googlefonts/inter |
| Available weights | 400–700 (variable), upright and italic | 400–700 (variable), upright and italic | 100–900 (variable), upright and italic; optical size axis 14–32 |
| Weights used | 700 | 400 | 600, 800 |
| Basic and extended Latin (including ä, ö, ü, ß, ẞ, „ “) | Complete | Complete | Complete |
| Cyrillic (Russian, Ukrainian and Belarusian letters) | **None** | Complete | Complete |

### Selected hosting

The fonts are hosted locally through Fontsource variable packages. They are
bundled with the application and served from the same origin. No third-party
font service is used at runtime.

| Font | Package | CSS family name |
| --- | --- | --- |
| Libre Baskerville | `@fontsource-variable/libre-baskerville` | `Libre Baskerville Variable` |
| Lora | `@fontsource-variable/lora` | `Lora Variable` |
| Inter | `@fontsource-variable/inter` | `Inter Variable` |

## Public deployment blockers

These questions are unresolved. They must be answered before any public
deployment, such as GitHub Pages.

1. **Reserved Font Names.** Libre Baskerville and Lora have Reserved Font
   Names. Fontsource distributes them as subset WOFF2 files under the original
   names. Under the SIL Open Font License, subsetting or converting a font may
   create a Modified Version, which may not use a Reserved Font Name. Whether
   this applies to the Fontsource files must be confirmed.
2. **Licence-notice discrepancy.** The upstream `OFL.txt` for Libre
   Baskerville includes "with Reserved Font Name Libre Baskerville" in its
   copyright line. The licence file in the Fontsource package omits that
   phrase. The Lora package keeps its Reserved Font Name statement. The
   correct notice to ship must be confirmed.

## Initial typography settings

These values are starting points for evaluation in the browser. They may change
after that evaluation.

| Element | Font | Size | Weight | Colour | Other settings |
| --- | --- | --- | --- | --- | --- |
| "Your learning space" label | Inter | 12px | 800 | Deep Mineral Green `#215F55` | Uppercase; letter spacing 1.4px |
| "My questions" page heading | Libre Baskerville | 28px | 700 | Oxford Blue `#163B60` | — |
| "Saved questions" section heading | Libre Baskerville | 22px | 700 | Oxford Blue `#163B60` | — |
| Thought and question text | Lora | 17px | 400 | Oxford Blue `#163B60` | Normal (non-italic) style; line height 1.55 |

## Contrast check for the initial settings

The ratios are taken from `docs/design/colour-palette.md`. At WCAG AA, normal
text needs 4.5:1. Large text needs 3:1, where large means at least 24px regular
or at least 18.66px bold.

Each element is checked against the background it appears on.

| Element | WCAG category | Background | Ratio | Result |
| --- | --- | --- | --- | --- |
| "Your learning space" (12px, 800) | Normal text | Warm Ivory `#FAF6EC` | 6.87 | Pass |
| "My questions" (28px, 700) | Large text | Warm Ivory `#FAF6EC` | 10.64 | Pass |
| "Saved questions" (22px, 700) | Large text | Warm Ivory `#FAF6EC` | 10.64 | Pass |
| Thought text (17px, 400) | Normal text | Blue Violet Thought of the Day card `#E9E7F5` | 9.41 | Pass |
| Question text (17px, 400) | Normal text | Eucalyptus card `#D3E3DE` | 8.65 | Pass |
| Question text (17px, 400) | Normal text | Ocean card `#D4E1E8` | 8.60 | Pass |

The 12px uppercase label is the smallest text in the set. Its legibility should
be checked in the browser, in addition to its contrast.

## Wordmark

The wordmark uses Libre Baskerville. These properties remain open for visual
evaluation with the vertical brand lockup (`docs/design/brand-lockup.md`):

- size;
- weight;
- letter spacing;
- relationship to the mascot, which must keep its original proportions.

## Implementation notes

### Visual playground (current)

The visual playground (`playground/`, see PD-011 in
`docs/product-decisions.md`) is a design evaluation tool with synthetic data.
It is not the production frontend.

- `@fontsource-variable/libre-baskerville`, `@fontsource-variable/lora` and
  `@fontsource-variable/inter` are pinned at version 5.3.0 in
  `playground/package.json`.
- `playground/src/fonts.ts` imports the default stylesheet of each package. It
  provides the upright variable weight axis only: 400–700 for Libre Baskerville
  and Lora, 100–900 for Inter. Italic styles and the Inter optical size axis
  are not imported.
- The browser downloads a font subset only when the page uses characters from
  it.
- The CSS uses the Fontsource family names listed above. The wordmark and
  heading stack is Libre Baskerville Variable, then Lora Variable.
- The licence texts are stored in `playground/public/licenses/` and copied into
  the build output. They are identical to the `LICENSE` files of the installed
  packages, so they carry the Libre Baskerville notice discrepancy described in
  "Public deployment blockers".

### Production frontend (not implemented)

These notes apply when the fonts are integrated into a production frontend.

- Use the CSS family names that Fontsource provides, listed above.
- Ship each font's licence text with the built application.
- Include only the weights and styles in use, to limit file size.

## Open items

- Wordmark size, weight and letter spacing.
- Final values after browser evaluation.
- Remaining type scale: body text, metadata, buttons and navigation sizes.
- Resolution of the public deployment blockers above.
