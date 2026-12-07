# PDF Viewer Verification

Synthetic PDF fixtures and browser checks for the temporary PDF viewer of the
visual playground (`?pdf-viewer`). They reproduce the verification recorded in
[PDF viewer integration](../../../docs/pdf-viewer-integration.md) and
[PD-013](../../../docs/product-decisions.md#pd-013-render-original-pdf-pages-in-the-browser-through-an-isolated-viewer-boundary).

| Kind | State |
| --- | --- |
| Verified | On 7 December 2026 every script passed against production builds with the base paths `/` and `/FREDL/`, and the browser checks also passed against the development server. |
| Not included | CI integration. The scripts are run by hand. No generated PDF, report or screenshot is committed. |

## What is here

| Path | Purpose |
| --- | --- |
| `generate.sh` | Generates every fixture into `out/fixtures/` and writes `manifest.json` with tool versions and checksums. |
| `fixtures/chrome_pdfs.mjs` | Prints a two-page scientific paper, a 1000-page document and an image-only page with Chrome. |
| `fixtures/raw_pdfs.py` | Writes PDFs by hand: non-embedded standard fonts, a predefined Japanese CMap, a JPEG 2000 image and link actions. |
| `fixtures/derived_files.py` | Writes empty, non-PDF, truncated and damaged files. |
| `fixtures/write_manifest.py` | Writes the manifest. |
| `fixtures/expected.json` | Expected properties and purpose of every fixture. |
| `check-fixtures.mjs` | Checks generated fixtures against `expected.json`. |
| `browser/verify-build.mjs` | Full check of one running build: My questions, every fixture, runtime asset requests, navigation, selection, zoom, a 1000-page document, replacement and disposal. |
| `browser/link-actions.mjs` | Link annotations and PDF scripting. Keeps requests made by the application apart from navigation that follows a user's click. |
| `browser/replacement-races.mjs` | Replacement, closing and failures while a document is still loading. |
| `browser/missing-runtime-assets.mjs` | A copy of a build with four runtime assets removed, which records what the viewer does then. |
| `browser/common.mjs` | Shared browser set-up and reporting. |

Each browser script prints one line per check, writes a JSON report and
screenshots to the given output directory, and exits with status 1 if any
check fails. Chrome runs headless with a fresh temporary profile. Every
request outside the application origin is aborted and recorded, so no
external site is contacted.

## Prerequisites

| Tool | Version | Source |
| --- | --- | --- |
| Node.js | 22.13 or later (22.23.4 used) | system |
| `playwright-core` | 1.65.2, exact | `npm ci` in this directory; it downloads no browser |
| Google Chrome | not pinned (153.0.8010.36 used) | system; `CHROME_PATH`, default `/usr/bin/google-chrome` |
| Python | 3.10 or later (3.13.15 used) | system |
| Pillow | 13.0.0, hash-checked | `.venv` in this directory; only encodes the JPEG 2000 image |
| Ghostscript | not pinned (10.06.0 used) | system |
| Playground dependencies | from `playground/package-lock.json` | `npm ci` in `playground/` |

These tools are isolated from FREDL. `playwright-core` has its own
`package.json` and lockfile here, so it is not a dependency of the playground
or of its build. Pillow is installed only into `.venv` here and is not part of
`pyproject.toml` or `uv.lock`. `check-fixtures.mjs` reads PDFs with the
`pdfjs-dist` that the playground already installs. The Python files pass the
repository's `make lint-strict`. `generate.sh` uses GNU `realpath` and is
meant for Linux.

## Commands

Run from this directory.

```bash
npm ci
python3 -m venv .venv
.venv/bin/pip install --require-hashes -r requirements.txt

./generate.sh                  # writes out/fixtures/
node check-fixtures.mjs        # checks out/fixtures/
```

Each build is checked in turn from `playground/dist/`, the playground's normal
ignored output. Builds must not be written below `playground/` elsewhere,
because the development server would read their `index.html` as an entry
point.

```bash
# Base path /
(cd ../.. && npm run build && npx vite preview --port 4173 --strictPort) &
node browser/verify-build.mjs http://127.0.0.1:4173/ out/fixtures out/report-root
node browser/link-actions.mjs http://127.0.0.1:4173/ out/fixtures out/report-root
node browser/replacement-races.mjs http://127.0.0.1:4173/ out/fixtures out/report-root
node browser/missing-runtime-assets.mjs ../../dist / out/fixtures out/report-root
# Stop the preview server, then repeat for the base path /FREDL/
(cd ../.. && PLAYGROUND_BASE=/FREDL/ npm run build && PLAYGROUND_BASE=/FREDL/ npx vite preview --port 4173 --strictPort) &
node browser/verify-build.mjs http://127.0.0.1:4173/FREDL/ out/fixtures out/report-fredl
node browser/link-actions.mjs http://127.0.0.1:4173/FREDL/ out/fixtures out/report-fredl
node browser/replacement-races.mjs http://127.0.0.1:4173/FREDL/ out/fixtures out/report-fredl
node browser/missing-runtime-assets.mjs ../../dist /FREDL/ out/fixtures out/report-fredl
```

The first three browser scripts also run against the development server, for
example `node browser/verify-build.mjs http://127.0.0.1:5173/ out/fixtures
out/report-dev`. Replacement steps settle for three seconds, because the
development server needs up to 2.5 seconds where a production build needs
about 0.5.

`verify-build.mjs` saves one synthetic question to check that My questions
still works. It stays in the temporary browser profile, which is deleted.

## Determinism

Measured by generating the fixtures twice on the same machine:

| Fixture | Result | Cause |
| --- | --- | --- |
| `standard-fonts`, `cjk-cmap`, `jpx-image`, `link-actions`, `cmyk-figures`, `empty`, `plain-text`, `random-bytes`, both PNG files | Byte-identical | Hand-written PDFs; fixed Ghostscript output (`-dOmitInfoDate -dOmitID -dOmitXMP`); a seeded generator for the random bytes. The JPEG 2000 image is stable for one Pillow version. |
| `scientific-paper`, `large-1000-pages`, `scanned-image-only`, `truncated`, `broken-xref` | Identical except `/CreationDate` and `/ModDate` | Chrome writes the current time; the last two are derived from the paper. |
| `password-protected` | Differs | The encryption key depends on a random document ID. |

Chrome's output also depends on the Chrome version and on the installed
system fonts (DejaVu Serif and DejaVu Sans for text, other fonts for MathML).
Another machine produces valid but different files, so `check-fixtures.mjs`
checks properties, not checksums. Viewer rendering of non-embedded fonts
depends on the fonts installed where the browser runs.

## Licence and provenance

- The scripts are part of FREDL and fall under its MIT License.
- All fixture content is synthetic and written in the scripts. No external
  document, image or dataset is used. Link targets use `example.org`, and the
  Launch and `file:` targets are synthetic names.
- The tools are used, not distributed: `playwright-core` (Apache-2.0), Pillow
  (MIT-CMU), Ghostscript (AGPL-3.0, run as a separate program), Chrome. None
  of them enters the playground build or the repository.
- Fonts embedded by Chrome come from the local system. The generated PDFs stay
  local, so these fonts are not redistributed.

## Ignored output

The repository's `.gitignore` excludes `node_modules/`, `.venv/` and `out/`
in this directory. `generate.sh` refuses an output directory inside the
repository unless it is below `out/`, and the private-file hook blocks `.pdf`
files from commits.
