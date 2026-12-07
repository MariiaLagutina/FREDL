# Reading Workspace Verification

Reproducible browser checks for the **Reading** workspace (`RW.0–RW.2`) in
`playground/`.

## Prerequisites

- Build `playground/` (`npm run build`) and serve it (for example `npm run preview`).
- Install `playwright-core` in `../pdf-viewer/` and generate the synthetic PDF
  fixtures in `../pdf-viewer/out/fixtures/`.

## Usage

```bash
node verify-reading-workspace.mjs http://127.0.0.1:4173/ ../pdf-viewer/out/fixtures /tmp/rw-report
```

Writes a JSON summary (`report.json`) to `<outDir>` and exits non-zero on
any failed assertion or console error. Do not commit generated reports.
