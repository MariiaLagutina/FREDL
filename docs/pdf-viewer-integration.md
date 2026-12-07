# PDF Viewer Integration

**Recorded:** 7 December 2026 (FE-READING.1); build checks, verification
scripts and decision record added the same day (FE-READING.3)
**Decision:** [PD-013](product-decisions.md#pd-013-render-original-pdf-pages-in-the-browser-through-an-isolated-viewer-boundary);
licence notices in [PD-011](product-decisions.md#pdf-viewer-notices)
**Scope:** technical integration of React-PDF into the visual playground. This
is not the Reading workspace. It does not connect PDFs to the library, to
questions or thoughts, or to retrieval.

PDF viewing is powered by React-PDF by Wojciech Maj, built on Mozilla's PDF.js.

## Status

| Kind | State |
| --- | --- |
| Verified | A reusable `PdfViewer` component renders one original page of a local PDF with a canvas, a selectable text layer and an annotation layer (links). A temporary technical page at `?pdf-viewer` exercises it: open a file, previous and next page, direct page entry, zoom, loading state, failure messages, replacement and closing of a document. Checked in Chrome against production builds with the base paths `/` and `/FREDL/`, and against the development server. |
| Verified | React-PDF and PDF.js are loaded only when `?pdf-viewer` is opened. The My questions page loads none of their code, and its question capture still works. |
| Verified | All PDF.js files are served by the application itself. The application makes no request outside its origin. The only off-origin request observed was the navigation that follows a user's click on an external link inside a PDF. |
| Verified | PDF scripting is off. A `javascript:` URI, a JavaScript action, a Launch action, a `file:` URI, a relative URI and a JavaScript open action produce no link and run nothing. External `https:` and `mailto:` links open only on a user's click, in a new tab with `rel="noopener noreferrer nofollow"`. |
| Verified | The build stops unless each PDF.js runtime asset directory of the installed package holds exactly the files of a version-specific inventory: a missing, renamed, substituted or unexpected asset or licence file, a missing worker or a different `pdfjs-dist` version stops it. Regression tests cover each case. |
| Verified | The synthetic fixtures and the browser checks are reproducible from [`playground/verification/pdf-viewer/`](../playground/verification/pdf-viewer/README.md). They are run by hand, not in CI. |
| Active work | Owner review of this integration. |
| Hypotheses | How the Reading workspace should present pages, controls and source links is not designed. The temporary toolbar is not a proposal for it. |
| Not implemented | My library, document indexing, search, generated answers, capture of questions or thoughts from a PDF, persisted highlights or annotations, reading events, analytics, password entry, OCR, a mobile reading interface. |

## Dependency Selection

| Package | Version | Role |
| --- | --- | --- |
| `react-pdf` | 11.1.0 (pinned exactly) | React components `Document` and `Page` |
| `pdfjs-dist` | 6.5.438 (transitive, pinned exactly by `react-pdf`) | PDF.js API and worker |

The project uses React 19.3.1, TypeScript 7.0.2, Vite 8.4.1 and Node.js 22.23.
React-PDF 11.1.0 (14 November 2026) is the latest stable release. Its peer
dependencies are React, React DOM and `@types/react` `^19.0.0`, and it
requires Node.js 22.13 or later. `pdfjs-dist` 6.5.438 also requires Node.js
22.13 or later. The package is `react-pdf`, which displays existing PDFs, not
`@react-pdf/renderer`, which generates them.

`pdfjs-dist` is not a direct dependency. React-PDF requires one exact
`pdfjs-dist` version, and its documentation warns that the worker must match
that version. Installing it once, through React-PDF, avoids a second PDF.js.
The build checks this: `vite/pdfjsRuntimeAssets.ts` stops the build if the
application and React-PDF resolve different `pdfjs-dist` packages, or if the
installed version differs from the one React-PDF requires.

The installation added only new packages to `package-lock.json`. No existing
package version changed. `pdfjs-dist` has an optional dependency,
`@napi-rs/canvas`, a native canvas for Node.js. It is installed for
development on Linux, but it is never part of the browser build.

## Architecture

```text
main.tsx
  ├─ My questions (App)                    unchanged, no PDF code
  └─ ?pdf-viewer → lazy import ───────────┐
                                          ▼
               reading/PdfViewerSandbox.tsx   temporary technical page
                 file input, toolbar, status, failure messages
                                          │ file, page, zoom
                                          ▼
               reading/PdfViewer.tsx          reusable, controlled component
                 React-PDF Document + Page, worker set-up, asset URLs
                                          │
               reading/pdfViewerModel.ts      pure logic: pages, zoom, errors
               reading/pdfRuntimeAssets.ts    which PDF.js assets are served
               vite/pdfjsRuntimeAssets.ts     serves and emits those assets
```

- `PdfViewer` is controlled. Its owner holds the file, the page number and
  the zoom, and chooses the controls. The component has no toolbar, so the
  Reading design can replace `PdfViewerSandbox` without changing it.
- The viewer knows nothing about questions, thoughts, learning-memory storage,
  retrieval, indexing or a backend. It reports only the page count, load
  failures and the target page of a followed document link.
- The selected `File` is read in the browser and passed to the PDF.js worker.
  It is not uploaded, stored in `localStorage` or IndexedDB, or sent anywhere.
- A new selection gets a new React `key`. React-PDF then destroys the previous
  loading task and document, which terminates its worker. Closing the document
  does the same.
- Password-protected PDFs are reported, not opened. The viewer shows no
  password prompt, and the pending load is destroyed when the document is
  replaced or closed.
- React-PDF keeps the link handler from the first render of `Document`. The
  viewer therefore calls the latest `onNavigate` through a ref. Without the
  ref, internal links did nothing in testing.

### Temporary integration surface

`?pdf-viewer` replaces the My questions page with the technical page. The
navigation does not link to it, and the "Reading" navigation entry still does
nothing. Its plain styles live in `reading/pdfViewerSandbox.css`, which loads
with the lazy chunk.

## Worker and Runtime Assets

The worker follows React-PDF's recommended set-up for Vite. It is configured
in the module that renders `Document`:

```ts
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
```

Vite emits the worker of the installed `pdfjs-dist` as a hashed local file and
rewrites the URL for the base path, for example
`/FREDL/assets/pdf.worker.min-<hash>.mjs`. No CDN is used.

PDF.js fetches some data only when a document needs it. The data comes from
`pdfjs-dist`. `src/reading/pdfRuntimeAssets.ts` describes the asset groups
and their URLs. `vite/pdfjsDistInventory.ts` lists, for the pinned
`pdfjs-dist` version, every file of the four asset directories as a shipped
asset, a shipped licence file, or a deliberately excluded file with its
reason; it is used only by the build and is not part of the browser bundle.
The Vite plugin in `vite/pdfjsRuntimeAssets.ts` serves exactly the
inventory's assets below `<base>pdfjs/` in development and emits them into
the build. Every other path below that prefix returns 404. The dev server's
file-system allow list was not widened.

The plugin stops the build, and the development server, naming every problem
in one error, unless:

- the installed `pdfjs-dist` is the version the inventory describes;
- the PDF.js `LICENSE` and the worker exist;
- each asset directory holds exactly the inventory's files: none missing and
  none unexpected, so a renamed CMap or a file replaced by another with the
  same file count also stops it;
- the inventory agrees with the asset groups: the same directories and
  licence files, no name listed twice, and each group serves exactly the
  inventory's assets.

An update that adds, removes or renames any file in these directories
therefore fails until the inventory is reviewed. The checks are covered by
`vite/pdfjsRuntimeAssets.test.ts`, which runs them against altered copies of
the package and of the inventory. The plugin compares file names, not
contents or checksums.

| Asset | Shipped | Reason | Observed |
| --- | --- | --- | --- |
| CMaps (`cmaps/*.bcmap`, 168 files) | Yes | CID fonts that do not embed their encoding, mostly Chinese, Japanese and Korean text. Without them, such text does not render. | Fetched only for the CJK fixture (`UniJIS-UCS2-H`, `Adobe-Japan1-UCS2`) |
| `standard_fonts/FoxitSymbol.pfb`, `FoxitDingbats.pfb` | Yes | Non-embedded Symbol and ZapfDingbats fonts. Older scientific PDFs use Symbol for Greek letters and operators. With system fonts enabled, the browser default, PDF.js fetches only these two programs. | Fetched only for the standard-fonts fixture |
| Other standard fonts (Foxit serif and fixed, Liberation Sans) | No | Not fetched while system fonts are enabled. PDF.js substitutes local fonts such as Liberation Sans, Arial or DejaVu Sans; see "Standard fonts and system font fallback". Liberation Sans is licensed under the GPL v2 with font exceptions and is deliberately not shipped. | — |
| `wasm/openjpeg.wasm`, `jbig2.wasm` | Yes | JPEG 2000 and JBIG2 images, common in scanned journal pages | OpenJPEG fetched only for the JPEG 2000 fixture |
| `wasm/qcms_bg.wasm`, `iccs/CGATS001Compat-v2-micro.icc` | Yes | ICC colour conversion and the CMYK profile for print-oriented figures | Fetched only for the CMYK fixture |
| `wasm/quickjs-eval.*` | No | JavaScript inside PDFs (scripting). React-PDF does not enable scripting. | — |
| `wasm/*_nowasm_fallback.js` | No | Decoders for browsers without WebAssembly. All supported browsers have WebAssembly. | — |

These assets add 1.64 MB to the deployed files, almost all CMaps. A browser
downloads only the files that the open document needs.

### Standard fonts and system font fallback

PDF.js uses system fonts in browsers (`useSystemFonts` is on by default
there). For the fourteen standard PDF fonts, when a PDF does not embed them:

- Symbol and ZapfDingbats are always loaded from the shipped Foxit files,
  because system fonts rarely match their encodings.
- Helvetica, Times and Courier and their styles are drawn with a locally
  installed font, chosen from a fixed list in PDF.js: for Helvetica, for
  example, Helvetica, Arial, Liberation Sans, Nimbus Sans, DejaVu Sans and
  others; if none is installed, the browser's generic `sans-serif`, `serif`
  or `monospace` font. Glyph positions still come from the widths in the PDF,
  so text stays in place, but the letter shapes depend on the reader's
  machine.
- Liberation Sans, which PDF.js would otherwise download for Helvetica, is
  not shipped (GPL v2 with font exceptions). The Foxit serif and fixed fonts
  are not shipped either; PDF.js does not request them while system fonts
  are on.
- Fonts that are neither embedded nor standard, such as a non-embedded
  Japanese CID font, also use installed system fonts. Without a suitable
  font the text is drawn with a fallback font or not at all.

Rendering of such PDFs therefore differs between machines. A missing local
font gives no message in the viewer, only a PDF.js console warning. The text
layer is built from the character codes in the PDF and is expected to be
unaffected; this was not verified separately.

### Missing runtime assets

The build cannot omit a runtime file, but a deployment can still lose one. In
that case PDF.js continues without the file and the viewer shows no error.
This was verified on a copy of a build with four files removed:

| Removed file | Document | Result |
| --- | --- | --- |
| `wasm/openjpeg.wasm` | JPEG 2000 image | The image is not drawn. PDF.js also requests `openjpeg_nowasm_fallback.js`, which is not shipped. |
| `cmaps/UniJIS-UCS2-H.bcmap` | Japanese text through a predefined CMap | The text is not drawn and is missing from the text layer. |
| `standard_fonts/FoxitSymbol.pfb` | Non-embedded Symbol font | The glyphs are drawn with a local system font, with slightly different shapes. |
| `wasm/qcms_bg.wasm` | CMYK figures | PDF.js uses its built-in CMYK conversion; no visible difference in the synthetic fixture. |

In each case the page reports success and only a console warning appears.

## Licences

The complete licence inventory of the viewer is kept in one place,
[PDF viewer notices](product-decisions.md#pdf-viewer-notices) in PD-011: the
bundled packages and their licences, every licence file copied into the
build with the component it covers, its licence, size and SHA-256, the files
that are not shipped, and the audit required when React-PDF or PDF.js is
updated.

In short: React-PDF, the PDF.js API and their eight small dependencies pass
through the bundler and are covered by the generated
`licenses/third-party-code.md`. The worker and the runtime data do not, so the
plugin copies their ten licence files, byte for byte, from the installed
package into `licenses/pdfjs-dist/` at build time, which keeps each notice in
step with the installed version. The existing font and Rolldown notices in
`playground/public/licenses/` are unchanged.

## Verification With Synthetic PDFs

The fixtures are synthetic and generated locally by the scripts in
[`playground/verification/pdf-viewer/`](../playground/verification/pdf-viewer/README.md),
which also contain the browser checks. The generated files are not
committed: PDF files are blocked by the private-file hook, and the output
directory is ignored. Most fixtures are printed by Chrome from HTML, which
gives embedded subset fonts, MathML formulas, tables, SVG figures, two columns
and links. Hand-written PDFs cover non-embedded standard fonts, a non-embedded
Japanese CID font, a JPEG 2000 image and every kind of link action.
Ghostscript produces CMYK and password-protected variants.

Visual rendering and text-layer extraction are separate results. The canvas
can show a formula or a table correctly while its text layer loses the
structure.

| Fixture | Visual rendering | Text layer |
| --- | --- | --- |
| Two-column paper, 2 pages | Correct: columns, headings, justified text | Selection follows reading order within a column; line breaks are kept by mouse selection |
| Display formulas (sums, integrals, fractions, roots, matrix) | Correct as drawn by the producer | Flattened: `x_i` becomes `𝑥𝑖`, sub- and superscripts and fraction structure are lost |
| Inline symbols (Greek, ∀ ∃ ∑ ∫ ≤ ≈ ⇒ ℝ …) | Correct | Correct Unicode, including mathematical italic letters |
| Table | Correct | Row and column structure lost; adjacent cells can merge, for example `k = 60` followed by `0.487` |
| Vector figures and diagrams | Correct | Labels drawn as text are extracted as loose text |
| Non-embedded Symbol and ZapfDingbats | Correct after the Foxit fonts were fetched | Greek letters and operators map to Unicode |
| Non-embedded Japanese CID font | Correct, with a local system font (Noto CJK) | Correct Unicode |
| JPEG 2000 image | Correct | — |
| CMYK content | Correct, converted through the ICC profile | Unchanged |
| Image-only scanned page | Correct raster | Empty: no text to select (no OCR) |
| Internal links (sections, table, reference, footnote) | — | Followed links open the target page |
| External links | — | Rendered with `target="_blank"` and `rel="noopener noreferrer nofollow"`; never opened automatically |
| Link actions: `https:`, `mailto:`, internal, `javascript:`, JavaScript, Launch, relative, `file:`, JavaScript open action | — | Only the `https:`, `mailto:` and internal links become links; the others produce no link, and no script runs |
| 1000-page document | First page about 0.5–1.1 s after selection; jump to page 1000 about 0.1 s | Text layer present |
| Damaged cross-reference table | Recovered and rendered (PDF.js warning "Indexing all PDF objects") | Present |
| Empty, random bytes, plain text named `.pdf`, truncated | Not opened: "damaged, incomplete or not a valid PDF", with PDF.js detail | — |
| Password-protected | Not opened: "protected by a password … not supported yet" | — |
| PNG image | Refused before PDF.js: "not a PDF" | — |

No fixture caused a request outside the application origin. JBIG2 images were
not tested, because
no local JBIG2 encoder was available. The JBIG2 decoder is configured like
the tested OpenJPEG decoder, but it has not been exercised.

## Performance

Measured on 7 December 2026 from production builds with base path `/`, after
the build checks were added. Sizes are bytes; gzip at level 9.

| Item | Before | After |
| --- | --- | --- |
| Main JavaScript (My questions) | 262,019 (gzip 78,109) | 264,984 (gzip 79,301) |
| Viewer chunk (React-PDF, PDF.js API, viewer code) | — | 653,332 (gzip 195,051), loaded on demand |
| Viewer CSS (text and annotation layers, technical page) | — | 12,790 (gzip 2,917), loaded on demand |
| PDF.js worker | — | 1,271,915 (gzip 378,121), loaded when a PDF is opened |
| WebAssembly decoders | — | openjpeg 220,817; jbig2 103,671; qcms 96,589 |
| CMaps, Symbol fonts, ICC profile | — | 1,165,667; 46,242; 8,464 |
| Whole build output | 1,701,364 | 5,343,361 |

The main chunk grows by about 3 KB for the lazy-loading boundary. Vite warns
that the viewer chunk exceeds 500 KB. The warning is accepted because the
chunk loads only with the technical page; the chunk limit was not changed.

Observations in headless Chrome, 1440 × 1000, device pixel ratio 1:

- The first page of the scientific fixture rendered about 0.5–1.0 s after
  selection, including the first download of the worker.
- The page heap of the main thread stayed between 5.5 and 7.4 MB while the
  1000-page document was open and browsed. This does not include the worker's
  memory, which was not measured.
- After six alternating replacements of the 1000-page and 2-page documents,
  one worker remained; after closing, none.
- Thirty rapid "Previous" clicks on the 1000-page document took 1.9–2.9 s
  until the last page was rendered. Each click renders a page; earlier renders
  are cancelled by React-PDF.

## Known Limitations

- One page is shown at a time. There is no continuous scrolling, thumbnails,
  outline, search inside the document, rotation or fit-to-width.
- A followed internal link opens the target page but does not scroll to the
  exact position of the destination.
- Page numbers are physical pages. Printed page labels are not read or shown.
- Password-protected PDFs, PDF forms (`renderForms` is off), XFA and
  JavaScript actions are not supported.
- Non-embedded fonts other than Symbol and ZapfDingbats depend on locally
  installed system fonts, so their rendering differs between machines; see
  "Standard fonts and system font fallback".
- A runtime asset that is missing from a deployment is not reported in the
  viewer; see "Missing runtime assets".
- Relative URIs in PDF links are dropped, because no document base URL is
  given to PDF.js.
- No OCR: image-only pages have no text layer.
- The text layer does not preserve formula or table structure.
- The technical page has no keyboard shortcuts and is desktop-only.
- Verification ran in headless Chrome only. Firefox, Safari, real
  high-density displays and the worker's memory were not checked. The browser
  checks are committed scripts run by hand; they are not part of CI, and
  there are no React component tests. The backlog item "reproducible React
  component and browser tests" still applies to CI integration.

## Future Integration Considerations

These are open questions for later milestones. None is implemented.

- **Stable document identifiers.** A file name or a browser `File` object is
  not a stable identity. Content fingerprints already exist in the Python PDF
  pipeline; the frontend and backend should agree on one identifier before
  questions or thoughts refer to a document.
- **Physical pages and printed labels.** PDF.js page numbers are physical. A
  book's printed labels (`xii`, `237`) can differ and can be missing or
  inconsistent. Source references should store the physical page and show the
  label only when it is reliable.
- **Selected text and coordinates.** A text-layer selection gives Unicode text
  that can differ from the visual content (formulas, tables, ligatures). A
  saved passage needs the physical page, the PDF-space coordinates of the
  selection and the extracted text, and must keep the original page as the
  evidence.
- **Source references from questions and thoughts.** A question or thought
  could later refer to a document, page and region. The viewer's
  `onNavigate` and controlled page number are the intended entry points; the
  domain models are not changed by this milestone.
- **Explicit reading events.** Opening a document, changing a page or
  following a link are events. They are not evidence of attention,
  comprehension or interest.
- **Observed behaviour versus inferred understanding.** Any future reading
  signal must keep its type and intent, rank below explicit user feedback, and
  never be presented as proof that the user understood something.
