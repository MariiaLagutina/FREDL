# FREDL Typography

## Status

| Area | Status |
| --- | --- |
| Font families | Selected |
| Numerical settings (sizes, weights, spacing, line height) | Initial values for browser evaluation. Not final. |
| Wordmark size, weight and letter spacing | Open. To be decided after visual evaluation. |
| Colours | From the approved palette in `docs/design/colour-palette.md`, including its December 2026 content colour revision |
| Font hosting | Selected (PD-012): Libre Baskerville and Lora from unmodified official upstream files, Inter through its Fontsource package. All are hosted locally. |
| Cyrillic fallback | Selected: Lora, used for Libre Baskerville |
| Licences, weights and character coverage | Verified. See "Font sources and coverage". |
| Public deployment | The font licensing blockers are resolved. See "Public deployment blockers". Other deployment prerequisites are listed in PD-011 and PD-012 in `docs/product-decisions.md`. |
| Frontend implementation | Visual playground only: Libre Baskerville and Lora are served from the official upstream files, Inter from Fontsource. Not implemented in a production frontend. |
| Viewport scope | Desktop-first. Narrow screens are out of scope. See "Known limitations". |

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
repository, and against the upstream repositories listed below. Character
coverage was read from the `cmap` table of each font.

| | Libre Baskerville | Lora | Inter |
| --- | --- | --- | --- |
| Licence | SIL Open Font License 1.1 | SIL Open Font License 1.1 | SIL Open Font License 1.1 |
| Reserved Font Name | Yes: "Libre Baskerville" | Yes: "Lora" | No |
| Upstream source | impallari/Libre-Baskerville | cyrealtype/Lora-Cyrillic | rsms/inter (Google Fonts build: googlefonts/inter) |
| Font version in use | 2.005 | 3.021 | 4.001 |
| Available weights | 400–700 (variable), upright and italic | 400–700 (variable), upright and italic | 100–900 (variable), upright and italic; optical size axis 14–32 |
| Weights used | 700 | 400 | 600, 800 |
| Basic and extended Latin (including ä, ö, ü, ß, ẞ, „ “) | Complete | Complete | Complete |
| Cyrillic (Russian, Ukrainian and Belarusian letters) | **None** | Complete | Complete |

### Selected hosting

All fonts are served from the same origin as the application. No third-party
font service is used at runtime. See PD-012 in `docs/product-decisions.md`.

| Font | Source | CSS family name |
| --- | --- | --- |
| Libre Baskerville | Official upstream WOFF2, unmodified | `Libre Baskerville Variable` |
| Lora | Official upstream WOFF2, unmodified | `Lora Variable` |
| Inter | `@fontsource-variable/inter` 5.3.0 | `Inter Variable` |

Libre Baskerville and Lora have Reserved Font Names. Their files are used
exactly as the copyright holders publish them: they are not subsetted,
converted, instanced or renamed. Inter has no Reserved Font Name, so the
subset files that Fontsource distributes may be used under the SIL Open Font
License.

### Upstream file provenance

The files were downloaded from the pinned commits below and checked against
these SHA-256 checksums. The licence files are the upstream `OFL.txt` files,
byte for byte.

| File | Upstream repository and commit | Size (bytes) | SHA-256 |
| --- | --- | --- | --- |
| `playground/public/fonts/libre-baskerville/LibreBaskerville[wght].woff2` | [impallari/Libre-Baskerville](https://github.com/impallari/Libre-Baskerville) `d20160cfa0ac4c532327f85b3ca4054acf92ed38`, `fonts/webfonts/LibreBaskerville[wght].woff2` | 63980 | `bc57d896e20ed1d158872322f6afa6ef5667797866fb9e1e4d3c4639242086b7` |
| `playground/public/licenses/libre-baskerville-OFL.txt` | Same commit, `OFL.txt` | 4601 | `28f6979946897ff9d8771ce4949e6c51fbfee99c29f31a93ffa575171ac37622` |
| `playground/public/fonts/lora/Lora[wght].woff2` | [cyrealtype/Lora-Cyrillic](https://github.com/cyrealtype/Lora-Cyrillic) `0caf2e6389163dd49e5f973d7ed8bf42e60d83a2` (tag `v3.021`), `fonts/webfonts/Lora[wght].woff2` | 84272 | `e4359fb64060d178a1a2d14e56e6dcba97a79361328e0492b67891e7a454e1e3` |
| `playground/public/licenses/lora-OFL.txt` | Same commit, `OFL.txt` | 4423 | `1d9a970809ac804b582a6ce7f0ebc4e7fefcbfd7ff6299cad35ee656a21be716` |

The Libre Baskerville commit is the one referenced by the family's
`METADATA.pb` in `google/fonts`. The upstream licence files contain CRLF line
endings and trailing spaces. `.gitattributes` and `.pre-commit-config.yaml`
exclude exactly these files from end-of-line conversion and whitespace fixes,
so they stay identical to upstream.

## Public deployment blockers

Both font licensing blockers were resolved on 6 December 2026 by PD-012. Their
original wording is kept for reference.

1. **Reserved Font Names.** *Resolved.* Libre Baskerville and Lora have
   Reserved Font Names. Fontsource distributes them as subset WOFF2 files under
   the original names. Under the SIL Open Font License, subsetting or
   converting a font may create a Modified Version, which may not use a
   Reserved Font Name. The audit confirmed that the Fontsource files are
   subsets with reduced name metadata (for example, the licence description
   record is removed). No public permission covering their use under the
   Reserved Font Names was found. The playground now serves the unmodified
   files published by the copyright holders instead.
2. **Licence-notice discrepancy.** *Resolved.* The upstream `OFL.txt` for
   Libre Baskerville includes "with Reserved Font Name Libre Baskerville" in
   its copyright line. The licence file in the Fontsource package omits that
   phrase. The playground now ships the upstream `OFL.txt` of each self-hosted
   font. The Inter licence text from its Fontsource package is unchanged.

Deployment prerequisites outside font licensing are listed in PD-011. The
notices for bundled third-party code are resolved there; see "Third-party
licence notices" in PD-011.

## Initial typography settings

These values are starting points for evaluation in the browser. They may change
after that evaluation. The heading sizes of FE-CORE.5 (page 28px, sections
24px, card titles 20px) are approved; see `docs/design/my-questions-page.md`.
Section headings were 22px before FE-CORE.5; they now use the fixed
`--type-section` size. The "Your learning space" label (Inter 12px, 800,
uppercase, letter spacing 1.4px) was removed from the page on 6 December
2026.

The approved values are fixed CSS custom properties in
`playground/src/styles.css`. The temporary Design controls panel that could
adjust them was removed on 6 December 2026. `playground/design-baseline-v1.json`
remains as the record of the FE-VISUAL.3 baseline; nothing reads it, and its
"Section heading size" and "Your learning space" values no longer apply.

| Element | Font | Size | Weight | Colour | Other settings |
| --- | --- | --- | --- | --- | --- |
| "My questions" page heading | Libre Baskerville | 28px | 700 | Oxford Blue `#163B60` | — |
| "Saved questions", "Saved thoughts" and "Quick capture" section headings | Libre Baskerville | 24px | 700 | Oxford Blue `#163B60` | Line height 1.25 for "Quick capture" |
| "New question" and "Quick thought" card titles | Libre Baskerville | 20px | 700 | Oxford Blue `#163B60` | Line height 1.2; one line |
| Saved-record tabs | Inter | 18px | 600 | `#44607C` unselected; Oxford Blue `#163B60` selected and on hover | Line height 1.3; same size and weight in every state |
| Saved-record tab count | Inter | 15px | 600 | Muted Grey `#666865` | Tabular figures |
| Thought of the Day "Example" label | Inter | 11px | 600 | Blue Violet `#62528F` | Uppercase; letter spacing 0.04em |
| Navigation labels | Inter | 22px | 600 | `#3F5E7A` inactive; Oxford Blue `#163B60` on hover and when active | Same size and weight in every state |
| Compact Quick capture editors | Lora | 16px | 400 | Oxford Blue `#163B60` | Line height 1.5 |
| Thought and question text | Lora | 17px | 400 | Oxford Blue `#163B60` | Normal (non-italic) style; line height 1.55 |

## Contrast check for the initial settings

The ratios are taken from `docs/design/colour-palette.md`. At WCAG AA, normal
text needs 4.5:1. Large text needs 3:1, where large means at least 24px regular
or at least 18.66px bold.

Each element is checked against the background it appears on.

| Element | WCAG category | Background | Ratio | Result |
| --- | --- | --- | --- | --- |
| "My questions" (28px, 700) | Large text | Warm Ivory `#FAF6EC` | 10.64 | Pass |
| "Saved questions" and "Quick capture" (24px, 700) | Large text | Warm Ivory `#FAF6EC` | 10.64 | Pass |
| Card titles (20px, 700) | Large text | Pale Sage `#E5EBE2` | 9.47 | Pass |
| Unselected saved-record tab (18px, 600) | Normal text | Warm Ivory `#FAF6EC` | 6.06 | Pass |
| Saved-record tab count (15px, 600) | Normal text | Warm Ivory `#FAF6EC` | 5.21 | Pass |
| "Example" label (11px, 600) | Normal text | Blue Violet Thought of the Day card `#E9E7F5` | 5.51 | Pass |
| Inactive navigation (22px, 600) | Normal text | Pale Sage `#E5EBE2` | 5.60 | Pass |
| Thought text (17px, 400) | Normal text | Blue Violet Thought of the Day card `#E9E7F5` | 9.41 | Pass |
| Question text (17px, 400) | Normal text | Eucalyptus card `#D3E3DE` | 8.65 | Pass |
| Question text (17px, 400) | Normal text | Ocean card `#D4E1E8` | 8.60 | Pass |

The 11px uppercase "Example" label is the smallest text in the set. Its
legibility should be checked in the browser, in addition to its contrast.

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

- Libre Baskerville and Lora are declared in `playground/src/fonts.css`. Each
  has one `@font-face` rule for the upright style with the variable weight
  range 400–700 and `font-display: swap`. It points to the upstream file in
  `playground/public/fonts/`. There is no `unicode-range`, because each family
  is one complete file.
- Inter comes from `@fontsource-variable/inter`, pinned at 5.3.0 in
  `playground/package.json`. Its default stylesheet provides the upright
  weight axis 100–900 without the optical size axis. The browser downloads an
  Inter subset only when the page uses characters from it.
- `playground/src/fonts.ts` imports `fonts.css` and the Inter package. Italic
  styles are not loaded.
- The wordmark and heading stack is Libre Baskerville Variable, then Lora
  Variable, so Cyrillic text falls back to Lora.
- Files in `playground/public/` are copied into the build output unchanged,
  under their original names. The build uses the configured base path, for
  example `/FREDL/fonts/lora/Lora[wght].woff2`.
- The licence texts are stored in `playground/public/licenses/` and copied into
  the build output: the upstream `OFL.txt` for Libre Baskerville and Lora, and
  the `LICENSE` file of the Fontsource package for Inter.
- The fonts keep their own SIL Open Font License. FREDL's MIT License does not
  apply to them.

### Migration verification (6 December 2026)

The change from Fontsource to the upstream files for Libre Baskerville and Lora
was checked in headless Chrome against screenshots and measurements taken
before the change, at viewport widths of 1400, 1024 and 390 pixels.

- Layout: 29 elements were measured at each width. Their positions, sizes and
  line counts are unchanged, except the Thought of the Day text at 1400 pixels,
  which is 0.06 pixels wider. The wordmark is unchanged at weights 400 and 700.
- Rendering: the sidebar, wordmark, navigation (including hover and keyboard
  focus), headings and all Inter text are pixel-identical.
- Differences are limited to glyph edge anti-aliasing:
  - Lora at weight 400, which changed from version 3.008 to 3.021. Lora at
    weight 700 and Lora Cyrillic glyphs are pixel-identical.
  - The capital sharp s (ẞ) in Libre Baskerville. The font version is
    unchanged. Fontsource served this character from a separate subset file.
  No glyph shape change is visible at four times magnification.
- Fonts in use: the browser renders the wordmark and headings in Libre
  Baskerville, thoughts and questions in Lora, and interface text in Inter.
  Cyrillic text in the heading stack is rendered in Lora. No system fallback
  font is used.
- Build: the default build and a build with the `/FREDL/` base path contain
  both upstream fonts and all three licence texts with the checksums above, and
  no Libre Baskerville or Lora files from Fontsource. The preview server serves
  them without failed requests or console errors.

### Known limitations

FREDL is currently desktop-first. At a viewport width of 390 pixels the
playground layout overflows horizontally and the saved-question cards collapse.
This behaviour is identical before and after the font change, so it is not a
regression of the font migration. Narrow screens are out of scope, and mobile
design is deliberately deferred. This limitation is not a deployment blocker.

*6 December 2026 (FE-CORE.5):* the responsive layout was checked without
horizontal overflow at widths of 640 pixels and wider. Widths below 640
pixels were not checked and remain out of scope.

### Production frontend (not implemented)

These notes apply when the fonts are integrated into a production frontend.

- Use the CSS family names listed above.
- Serve fonts with Reserved Font Names only as unmodified upstream files
  (PD-012). Do not subset, convert or instance them.
- Ship each font's licence text with the built application.
- Include only the weights and styles in use, to limit file size.

## Open items

- Wordmark size, weight and letter spacing.
- Final values after browser evaluation.
- Remaining type scale: body text, metadata, buttons and navigation sizes.
