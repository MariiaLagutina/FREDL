# FREDL My library: Product and Architecture Specification

## Status

This document specifies the **My library** section and its local backend
persistence (**ML.0**). ML.1 (local storage and API) is implemented. ML.2.1
adds the visual interface in the playground; it shows an empty library, or a
labelled synthetic fixture preview, until ML.2.2 connects it to the API.

As with the rest of the visual playground
([PD-011](../product-decisions.md#pd-011-prototype-and-playground-status)),
the playground interface is not evidence that import, folders, or Reading
integration exist.

| Area | Current State |
| --- | --- |
| Reading workspace (`RW.0–2`) | Implemented in `playground/src/reading/`. Opens a browser-selected `File` via a temporary `Open PDF` control and stores `last_read_page` in `localStorage` under `name:size`. |
| PDF ingestion & retrieval utilities | Implemented and tested in `src/ingestion/pdf/` and `src/evaluation/pdf/`. Not connected to the FastAPI server or the frontend. |
| HTTP API (`src/api/app.py`) | Implemented for text/code BM25 `/search` and `/answer` over `data/raw` and `data/processed/bm25-index.json`, and for the ML.1 `/library/*` endpoints (`src/api/library.py`). |
| My library persistence & API (ML.1) | Implemented in `src/library/` and `src/api/library.py`; not connected to the frontend. |
| My library interface (ML.2.1) | Visual foundation in `playground/src/library/` with a labelled synthetic fixture preview (`?library-fixtures`); not connected to `/library/*`. |

---

## Approved Product Requirements

### Local Persistence and Privacy

- Imported PDF documents are stored permanently on the user's computer in a
  configurable local user-data directory outside the Git repository.
- User documents, covers, metadata, extracted text, retrieval indexes, and
  reading history remain private and local.
- Personal library access is restricted to the local application. No automatic
  cloud synchronisation, external metadata lookups, or document uploads occur.
- Opening a document for reading must not require completed RAG indexing.
- Do not automatically collect download URLs or original OS filesystem paths.

### Library Organisation

- **Automatic views** (computed from document records without duplicating data):
  - `All documents`
  - `Books`
  - `Research papers`
  - `Other documents`
  - `Favourites`
  - `Recently opened`
- **Virtual and nested folders:**
  - Users can create folders and nested subfolders to organise documents by any
    criteria (publishers, research topics, projects, personal interests, etc.).
  - Membership is virtual: one document can belong to multiple folders without
    duplicating files, `document_id` values, indexes, or reading annotations.
  - Deleting a folder never deletes its documents.
  - When deleting a parent folder that has subfolders, the user can choose to
    preserve the subfolders (moving them up to the deleted folder's parent) or
    delete the subfolders as well.

### Document Appearance and Cover Strategy

Document covers follow separate strategies depending on `document_kind`:

- **Books:**
  - Extract the original book cover locally from the imported PDF using the
    existing PDF.js renderer.
  - Use physical page `1` by default and allow the user to select another PDF
    page or upload a custom cover image.
  - Store the extracted or uploaded cover thumbnail locally.
  - Never replace existing original book covers with generated thematic designs.
- **Research papers:**
  - Do not use the first PDF page as a cover.
  - Generate a consistent FREDL cover using ordinary UI templates (no
    generative AI, no external services) from bibliographic metadata: `title`,
    `authors`, `year`, and optional publication `venue`.
  - Use muted colours from the predefined FREDL palette based on the paper's
    primary research topic.
  - Papers sharing the same primary topic must share the same cover colour.
  - Colour assignment is managed by FREDL rather than manually configured by
    the user.
  - Use a neutral appearance when classification is unavailable.
  - The classification system must not be restricted to machine learning.
  - Automatic semantic topic classification is deferred to **ML.6**.
- **Other documents:**
  - Use a neutral generated card by default, with optional selection of a PDF
    page or custom cover image.
- **Bookshelf (founder decision, 7 December 2026):**
  - The library has one presentation: the bookshelf. There is no
    Bookshelf/List switch and no list view; users browse only by moving
    through the shelf.
  - At desktop widths (from 1280px, verified at 1920 × 1080 and 1440 × 900)
    the shelf shows five documents in the upper row and three in the lower
    row. This asymmetric composition leaves the lower-right area to Fredl.
    Narrower windows show three above two.
  - Sliding-window navigation: documents 1–8, then 2–9, then 3–10. Each wheel
    gesture, arrow key, or Previous/Next step moves the window by exactly one
    document, forwards or backwards, and stops at both ends of the
    collection. Shelf slots, Fredl, and the library tools never move; only
    documents pass through the slots.
  - **Hidden navigation (founder decision, 8 December 2026):** when the
    global navigation sidebar is hidden, the shelf starts at the left of the
    window and gains whole slots in each row. Covers keep the size of the
    approved composition and are never made smaller to add slots. Each row
    still ends no further right than in the approved composition, so Fredl,
    the tools and the asymmetric shelf around Fredl stay unchanged. The
    capacity is measured from the rendered geometry (verified: 6 above 4 at
    1920 × 1080 and 1440 × 900, 4 above 3 at 1024 × 768).
  - Hiding or showing the navigation keeps the first visible document. If
    the shelf gains slots at the end of the collection, the last slots stay
    free; each backward step fills one. When the whole collection fits, it is
    shown from the start.
- **Paw-print cover indicators (founder decision):**
  - Replace heart icons with FREDL paw-print indicators placed directly on
    document covers while preserving the original document cover design.
  - Exactly three visible states:
    1. **Never opened:** one outlined paw.
    2. **Previously opened:** two small filled paw prints resembling natural
       tracks.
    3. **Favourite:** one large filled paw, replacing the two smaller prints.
  - Never display three paw prints simultaneously.
  - All three states are drawn in Warm Walnut (`#79543B`), as the library
    tool icons. On dark covers an ivory disc behind the indicator keeps the
    contrast.
  - Favourite status takes visual precedence over opening history; removing a
    favourite restores the underlying opening-history indicator.
- **Illustration colour (founder decision, 8 December 2026):** so that the
  library and Reading illustrations read as one series, the library
  illustration is displayed with saturation 70%, brightness 105%, contrast
  94%, warmth 8 (red × 1.0096, blue × 0.9904 in an SVG colour matrix) and no
  hue rotation. This is a CSS filter; the image file is unchanged, and its
  transparency, composition, size and position are unchanged. Maria chose
  the values with a temporary development-only editor, since removed.
- **Permanent Fredl composition (founder decision):**
  - Fredl (`assets/brand/illustrations/library-retriever-desk.webp`, an
    optimised WebP with transparency converted from the founder's artwork
    with the extended wooden desk; the original PNG is kept unchanged) is
    large and close to the books, permanently anchored to the lower-right
    corner of the workspace, independent of browsing, and in the same
    position in empty and populated libraries.
  - Fredl keeps the visual scale and horizontal position of the approved
    composition. The artwork sits high enough for the stack of books and the
    notebook on the desk to be fully visible, and is placed so that no
    document, caption, or tool overlaps it; in windows too short for both
    (such as 1024 × 768) avoiding overlap takes precedence and the desk is
    cropped by the window edge, never shown with a cut edge.
  - The illustration merges directly into Warm Ivory (`#FAF6EC`) with no
    border, frame, background panel, shadow, padding, or rounded corners.
    The only treatment is the founder-approved dissolve of the long left end
    of the desk into Ivory, starting at the stack of books; the armchair, the
    dog, and the books are not masked.
- **Library tools (founder decision):**
  - Five compact square tool buttons with prominent outlined icons in Warm
    Walnut (`#79543B`), 102px square with 12px gaps: a 2 × 2 block —
    **My folders**, **Sort**, **Notes**, **Add books** — whose top is level
    with the page heading row, and a fifth tile, **Add articles**, below the
    left column, nearer the centre of the screen.
  - The tool block sits up to 32px left of the page margin, nearer the
    shelf (founder decision, 8 December 2026), and only as far as the upper
    row keeps a column gap and 16px before it: 32px at 1920 × 1080, none at
    1440 × 900 and 1024 × 768, where the shelf already reaches the tools'
    column. Fredl's placement still uses the tools' approved position.
  - The only horizontal divider, under the automatic views, ends one page
    margin before the tools. Shelf browsing (range and Previous/Next) sits at the right of the
    search row; there is no separate browsing row.
  - **Add books** (books) and **Add articles** (research papers and other
    PDFs) are the only import entry points; there is no separate
    **Add documents** button. **My folders** appears only as a tile, not as
    a strip under the views. The tools are placeholders until their
    behaviour is implemented (import in ML.2.2, folders in ML.4).
- **Navigation toggle:** the shared hide/show navigation button sits
  immediately before the **My library** heading, as in Reading (see
  [my-questions-page.md](my-questions-page.md#hiding-the-navigation-sidebar)).
- **Empty library:** the same Fredl composition and tools, with welcome text
  placed directly on Warm Ivory, without a coloured container. The heading
  and description are centred, with centred text, in the free content area:
  below the views, left of Fredl's armchair and above the desk's stack of
  books, not in the whole viewport.

### Document Management

- Import one or multiple PDFs in a single batch.
- Suggest `document_kind` (`book`, `paper`, `other`) automatically on import,
  with manual correction by the user.
- Assign a persistent `document_id` independent of filenames, folders, and file
  content hashes.
- Editable bibliographic metadata (`title`, `authors`, `year`, `venue`,
  `publisher`, `document_kind`).
- Favourite and unfavourite documents.
- Library search and filtering (by text, automatic view, folder, and document
  kind).
- Filename-based duplicate warning on import with explicit user confirmation.
- Explicit user confirmation before replacing a document's PDF or deleting a
  document.
- Reuse existing indexing mechanisms when replacing a document.

### Reading Integration

- Open documents directly from **My library** into **Reading**.
- Restore `last_read_page` when reopening a previously read document.
- On first opening (when `last_read_page` is not set), start at
  `reading_start_page` — the beginning of the substantive text rather than the
  cover or administrative front matter — suggested from existing PDF processing
  results when available.
- Keep `reading_start_page` separate from `last_read_page`.
- Allow the user to manually correct `reading_start_page`.
- Preserve access to every original physical PDF page (`1..page_count`).
- Preserve explicit page navigation from **Search** and future bookmarks
  (explicit target page takes precedence over `last_read_page` and
  `reading_start_page`).
- Remove the temporary `Open PDF` action from **Reading** only after
  **My library** import and persistence work reliably.

### Product Principles and Guardrails

- No reading completion percentages, progress bars, productivity targets,
  streaks, or compulsory reading goals.
- Preserve the existing FREDL design system (`Warm Ivory #FAF6EC`,
  `Pale Sage #E5EBE2`, `Oxford Blue #163B60`, `Deep Mineral Green #215F55`,
  `Warm Stone #D7D0C3`) and sidebar navigation.
- Prefer simple, maintainable solutions over speculative infrastructure.
- Keep existing evaluation and research pipelines (`src/evaluation/`,
  `src/retrieval/validation/`) unchanged.

---

## Existing Components to Reuse

| Component | Location | Reuse Role in My library |
| --- | --- | --- |
| PDF identity extraction | `src/ingestion/pdf/metadata.py` (`read_pdf_identity`, `PdfBookIdentity`) | Extract initial PDF `title`, `author`, and `page_count` on import without external requests. |
| PDF page extraction & layout | `src/ingestion/pdf/pages.py` (`extract_pdf_pages`), `src/ingestion/pdf/reading_document.py` (`prepare_pdf_reading_document`) | Physical page text, dimensions, margin removal, and reading flows for start-page suggestion and RAG indexing. |
| PDF outline & heading matching | `src/ingestion/pdf/outline.py` (`read_pdf_outline`), `src/ingestion/pdf/headings.py` (`match_pdf_headings`, `_NON_CONTENT_TITLES`) | Identify `NON_CONTENT` front matter (`cover`, `copyright`) and the first verified content heading to suggest `reading_start_page`. |
| PDF record classification & chunking | `src/ingestion/pdf/pipeline.py` (`build_pdf_book_records`), `src/ingestion/pdf/retrieval_corpus.py` (`classify_pdf_records`, `PdfRecordRole`) | Detect `TABLE_OF_CONTENTS` / `UNSECTIONED_FRONT_MATTER` vs `CONTENT` records, and build indexable chunks for ML.5. |
| SHA-256 & incremental reuse pattern | `src/evaluation/pdf/multibook/library.py` (`PdfLibraryBookIdentity`), `src/retrieval/index_store/incremental.py` | Internal `pdf_sha256` calculation for file integrity and skipping redundant RAG re-indexing when content is unchanged. |
| FastAPI application | `src/api/app.py` (`create_app`) | Host local `/library/*` endpoints alongside `/health`, `/search`, and `/answer`. |
| PDF.js viewer & worker | `playground/src/reading/PdfViewer.tsx`, `playground/src/reading/pdfRuntimeAssets.ts` | Render PDF documents from local API responses and render book cover page thumbnails locally in the browser during import or cover-page change. |
| Reading workspace shell | `playground/src/reading/ReadingWorkspace.tsx`, `playground/src/App.tsx` | Accept an opened library document (`documentId`, `title`, initial/explicit page) and persist `last_read_page` via API. |

---

## Local Persistence and Privacy Boundaries

### Storage Location

- All personal library data lives in a single configurable local directory
  outside the Git repository, resolved from `FREDL_LIBRARY_DIR` (defaulting to
  an OS user-data path such as `~/.local/share/fredl/library/`).
- Keeping library data outside the repository ensures switching branches or
  worktrees never touches user documents and prevents accidental commits.

### On-Disk Layout

```text
<FREDL_LIBRARY_DIR>/
  library.sqlite              # SQLite database (metadata, folders, reading positions, RAG status)
  documents/
    <document_id>.pdf         # Permanent copy of each imported PDF
  covers/
    <document_id>.<ext>       # Locally rendered or user-uploaded cover thumbnail (png/webp/jpg)
  indexes/
    <document_id>/            # Per-document extracted/indexed RAG artefacts (ML.5)
```

### Privacy & Security Boundaries

- Restrict private library API access to the local application only.
  Private `/library/*` routes are disabled by default in `create_app()` and
  are registered only when `serve()` binds to an explicit loopback host
  (`127.0.0.1`, `localhost`, or `::1`). As defence in depth, local requests
  also enforce loopback `Host`, approved local FREDL frontend origins, and
  rejection of proxy/cross-site headers so unintended network interfaces and the
  public FREDL deployment never expose private library routes or data.
- Imported filenames are stored as display names (`original_filename`) only;
  full source OS paths and browser/download URLs are never requested or stored.
- Existing `data/raw` and `data/processed` paths and existing research,
  evaluation, and retrieval pipelines remain unchanged and separate from the
  personal library.

---

## Minimal Data Models and API Contracts

### SQLite Schema (`library.sqlite`)

Enable foreign keys (`PRAGMA foreign_keys = ON`) and WAL mode on connection.

1. **`documents`**
   - `id` (`TEXT PRIMARY KEY`) — UUIDv4 persistent `document_id`.
   - `document_kind` (`TEXT NOT NULL CHECK (document_kind IN ('book', 'paper', 'other'))`)
   - `title` (`TEXT NOT NULL`)
   - `authors` (`TEXT NOT NULL DEFAULT '[]'`) — JSON array of author strings.
   - `year` (`INTEGER`)
   - `venue` (`TEXT`)
   - `publisher` (`TEXT`)
   - `topic_key` (`TEXT`) — FREDL-managed primary topic identifier; `NULL` when unclassified.
   - `original_filename` (`TEXT NOT NULL`)
   - `pdf_sha256` (`TEXT NOT NULL`) — internal integrity and index-invalidation hash.
   - `file_size_bytes` (`INTEGER NOT NULL`)
   - `page_count` (`INTEGER NOT NULL`)
   - `is_favourite` (`INTEGER NOT NULL DEFAULT 0 CHECK (is_favourite IN (0, 1))`)
   - `cover_source` (`TEXT NOT NULL CHECK (cover_source IN ('pdf_page', 'custom_image', 'generated_card'))`)
   - `cover_page_number` (`INTEGER`) — physical page used when `cover_source = 'pdf_page'`.
   - `cover_asset_path` (`TEXT`) — relative path under `covers/` when a thumbnail file exists.
   - `reading_start_page` (`INTEGER NOT NULL DEFAULT 1`)
   - `last_read_page` (`INTEGER`) — `NULL` until the document has been opened in Reading.
   - `last_opened_at` (`TEXT`) — UTC ISO-8601 timestamp.
   - `rag_status` (`TEXT NOT NULL DEFAULT 'not_indexed' CHECK (rag_status IN ('not_indexed', 'indexing', 'indexed', 'failed'))`)
   - `rag_indexed_sha256` (`TEXT`)
   - `rag_error` (`TEXT`)
   - `created_at` (`TEXT NOT NULL`) — UTC ISO-8601 timestamp.
   - `updated_at` (`TEXT NOT NULL`) — UTC ISO-8601 timestamp.

2. **`folders`**
   - `id` (`TEXT PRIMARY KEY`) — UUIDv4.
   - `name` (`TEXT NOT NULL`)
   - `parent_id` (`TEXT REFERENCES folders(id)`) — `NULL` for root folders.
   - `created_at` (`TEXT NOT NULL`)
   - `updated_at` (`TEXT NOT NULL`)

3. **`document_folders`** (virtual membership)
   - `document_id` (`TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE`)
   - `folder_id` (`TEXT NOT NULL REFERENCES folders(id) ON DELETE CASCADE`)
   - `PRIMARY KEY (document_id, folder_id)`

### Minimal HTTP API Contracts (`/library/*`)

All endpoints validate inputs strictly and return explicit HTTP errors on invalid
PDFs, missing documents, or invalid page bounds (`1..page_count`).

- **Documents:**
  - `GET /library/documents?view=all|books|papers|other|favourites|recent&folder_id=&q=`
    → Returns matching document records (including assigned `folder_ids`).
  - `POST /library/documents/import` (multipart/form-data: one or more PDF files + optional `confirm_duplicate_filenames`)
    → Does not inherit the 10 MiB corpus ingestion limit
    (`DEFAULT_MAX_FILE_SIZE_BYTES`); streams uploads to disk and computes
    `pdf_sha256` incrementally so large scientific PDFs do not require loading
    entire files into memory. Supports partial success in batch imports: an
    invalid or unreadable PDF is reported per file without blocking other valid
    PDFs in the same batch. Checks for existing `original_filename` matches;
    unless confirmed, returns duplicate warnings for conflicting files without
    silently overwriting. For accepted files, writes `<document_id>.pdf`,
    extracts `PdfBookIdentity`, suggests `document_kind`, stores initial
    records, and returns per-file results.
  - `GET /library/documents/{document_id}` → Single document metadata record.
  - `PATCH /library/documents/{document_id}` → Update editable metadata
    (`title`, `authors`, `year`, `venue`, `publisher`, `document_kind`,
    `is_favourite`, `reading_start_page`).
  - `POST /library/documents/{document_id}/replace` (multipart/form-data: new PDF file + `confirm=true`)
    → Replaces `<document_id>.pdf`, updates `pdf_sha256`, `file_size_bytes`,
    `page_count`, clamps `last_read_page` / `reading_start_page` if needed,
    resets or reuses RAG status depending on `pdf_sha256`.
  - `DELETE /library/documents/{document_id}?confirm=true`
    → Deletes DB row, PDF file, cover thumbnail, and RAG index artefacts.
- **Document Binary & Covers:**
  - `GET /library/documents/{document_id}/file` → Streams `<document_id>.pdf` (`application/pdf`).
  - `GET /library/documents/{document_id}/cover` → Serves stored cover thumbnail image.
  - `PUT /library/documents/{document_id}/cover` (multipart/form-data or JSON + image upload from PDF.js thumbnail / custom file)
    → Saves cover thumbnail under `covers/`, updates `cover_source` and `cover_page_number`.
- **Reading Position:**
  - `PUT /library/documents/{document_id}/reading-position` (`{ "last_read_page": int }`)
    → Updates `last_read_page` and `last_opened_at` without touching `reading_start_page`.
- **Folders:**
  - `GET /library/folders` → Returns folder tree/list with document counts.
  - `POST /library/folders` (`{ "name": str, "parent_id": str | null }`)
  - `PATCH /library/folders/{folder_id}` (`{ "name": str?, "parent_id": str | null? }`)
  - `DELETE /library/folders/{folder_id}?subfolders=preserve|delete`
    → Deletes the folder and its `document_folders` rows; either re-parents
    direct subfolders to `folder.parent_id` (`preserve`) or deletes the
    subtree (`delete`). Never deletes any `documents` row.
  - `PUT /library/documents/{document_id}/folders` (`{ "folder_ids": list[str] }`)
    → Replaces virtual folder memberships for the document.

---

## Document Lifecycle

1. **Import:**
   - User selects one or more `.pdf` files in **My library**.
   - Backend checks `original_filename` against existing records; if duplicates
     exist, UI prompts for explicit confirmation before proceeding.
   - Backend validates PDF readability via `pypdf.PdfReader`, computes
     `pdf_sha256`, copies bytes atomically to `documents/<document_id>.pdf`,
     reads `PdfBookIdentity`, suggests `document_kind` (e.g. from page count
     and metadata heuristics), and sets initial `reading_start_page = 1`.
2. **Cover & Substantive Start Suggestion (ML.3):**
   - For books, the frontend renders page `1` locally with `PDF.js` and uploads
     the thumbnail to `PUT /library/documents/{id}/cover`.
   - For papers, the UI renders a deterministic template card from metadata and
     `topic_key` (neutral until classified).
   - Backend analyses outline (`read_pdf_outline`), heading matches
     (`match_pdf_headings`), and record roles (`classify_pdf_records`) to
     suggest `reading_start_page` (first verified content section after
     `NON_CONTENT` / `TABLE_OF_CONTENTS` front matter, defaulting to `1` for
     papers or PDFs without outline evidence).
3. **Reading:**
   - Opening a document from **My library** fetches `/library/documents/{id}/file`
     directly into `PdfViewer` regardless of `rag_status`.
   - Target page resolution order:
     1. Explicit page (e.g. from Search or future bookmarks)
     2. `last_read_page` (if previously opened)
     3. `reading_start_page` (first opening)
   - Navigating or scrolling updates `last_read_page` and `last_opened_at`;
     `reading_start_page` changes only on explicit user correction.
4. **Indexing (ML.5):**
   - Runs asynchronously after import/replacement via `build_pdf_book_records()`
     keyed by `document_id`, updating `rag_status` and `rag_indexed_sha256`.

---

## Replacement and Deletion Consistency Requirements

- **Identity stability:** `document_id` never changes on rename, metadata edit,
  folder reassignment, or PDF replacement.
- **Internal hash usage:** `pdf_sha256` is used strictly internally for
  integrity verification and RAG index invalidation. No user-facing document
  versioning or hash-based identity is exposed.
- **Replacement consistency:**
  - Requires explicit user confirmation.
  - Writes the new PDF to a temporary file first, validates it with
    `PdfReader`, then atomically replaces `documents/<document_id>.pdf`.
  - If `pdf_sha256` is unchanged, existing `rag_indexed_sha256` remains valid.
  - If `pdf_sha256` changed, existing RAG index artefacts for `document_id` are
    invalidated/removed and `rag_status` returns to `not_indexed` (re-indexed
    in ML.5).
  - `last_read_page` and `reading_start_page` are clamped to `1..new_page_count`
    if the new PDF is shorter.
- **Deletion consistency:**
  - Requires explicit user confirmation.
  - Removes `documents/<document_id>.pdf`, any `covers/<document_id>.*`,
    RAG index artefacts under `indexes/<document_id>/`, and the `documents`
    row (cascading `document_folders`).
- **Folder deletion consistency:**
  - Never deletes documents or their files/indexes/reading history.
  - Subfolder handling follows the explicit `subfolders=preserve|delete` choice.

---

## Acceptance Criteria and Incremental PR Boundaries

### Cross-Cutting Acceptance Requirements

- **Large PDF support:** Library imports must not inherit the existing 10 MiB
  corpus ingestion limit (`DEFAULT_MAX_FILE_SIZE_BYTES`). Large scientific PDFs
  must be supported via streamed reads, writes, hashing, and serving without
  unnecessarily loading entire files into memory.
- **Batch partial success:** Batch imports must handle each file
  independently and return per-file outcomes so one invalid or failing PDF
  never prevents other valid PDFs in the batch from being imported.
- **Test isolation:** Automated tests must use isolated temporary library
  directories (via `FREDL_LIBRARY_DIR` or explicit test paths) and must never
  read, write, or modify the user's actual library.
- **Local-only API boundary:** Private library API access must be restricted to
  the local application, preventing unintended network exposure and any access
  from the public FREDL deployment.
- **Pipeline isolation:** Existing research, evaluation, and retrieval
  pipelines must remain unchanged.

### Incremental PR Boundaries

1. **ML.1 — Local storage, SQLite, and import API**
   - `FREDL_LIBRARY_DIR` (outside Git) and `library.sqlite` initialised cleanly.
   - Single and batch PDF import, duplicate filename warning/confirmation,
     metadata read/update, PDF streaming, and `last_read_page` persistence.
   - Backend unit and API tests pass; existing CLI/eval tests unaffected.
2. **ML.2 — Functional My library UI and Reading integration**
   - `My library` active in `playground/` navigation with the bookshelf
     (ML.2.1), automatic views (`All`, `Books`, `Research papers`, `Other`,
     `Favourites`, `Recently opened`), search, favourite toggle, and generated
     neutral/thematic paper cover templates.
   - Clicking a document opens it in `ReadingWorkspace` via `document_id`,
     restores `last_read_page`, and persists updates across reloads.
3. **ML.3 — Original covers and substantive reading start**
   - Books extract page `1` cover locally via PDF.js and store thumbnail on
     backend; users can pick another page or upload a custom cover.
   - Backend suggests `reading_start_page` using existing PDF outline/heading/
     classification results; user can correct `reading_start_page` separately
     from `last_read_page`.
   - Temporary `Open PDF` button removed from `ReadingWorkspace` once import and
     persistence are verified end-to-end.
4. **ML.4 — Virtual folders and document management**
   - Nested virtual folders with multi-folder membership, parent deletion
     (`preserve` vs `delete` subfolders), metadata editor, and confirmed
     document replacement and deletion.
5. **ML.5 — RAG indexing integration**
   - Background/async PDF indexing per `document_id` reusing
     `build_pdf_book_records()`, `sha256`-based reuse/invalidation on
     replacement, and cleanup on deletion without blocking Reading.
6. **ML.6 — Automatic topic classification**
   - Assign `topic_key` automatically across general scientific/technical
     domains (not restricted to ML) to drive FREDL-controlled muted paper cover
     colours, with neutral fallback when unclassified.

---

## Known Limitations and Unresolved Technical Decisions

- **Scanned / image-only PDFs:** OCR is out of scope for ML.1–ML.5. Image-only
  PDFs can still be imported, covered, and read in **Reading**, with
  `reading_start_page` defaulting to `1` (manually correctable) and RAG
  indexing reporting limited/no extractable text.
- **Heuristic accuracy for `document_kind` and `reading_start_page`:** PDFs
  without embedded outlines or reliable metadata may fall back to defaults;
  both remain manually editable by the user.
- **Topic palette mapping (ML.2 / ML.6):** The exact set of muted thematic
  colour tokens (aligned with `docs/design/colour-palette.md` and WCAG AA
  contrast) for paper cover templates will be finalised in design review before
  ML.6 topic assignment.
- **Background indexing runner (ML.5):** Choice between FastAPI's built-in
  background worker/thread pool and a lightweight SQLite-backed job loop will
  be decided at ML.5 based on CPU/memory behaviour during multi-PDF imports.
