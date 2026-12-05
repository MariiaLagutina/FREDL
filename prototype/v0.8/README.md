# FREDL manual prototype v0.8

This folder preserves the FREDL manual prototype, version 0.8, as an unchanged
historical baseline.

> **Status.** v0.8 is a historical functional baseline. It is **not** the
> approved final visual design and **not** the production frontend. It was
> built to test whether returning to one's own reading questions is useful.
> It is not evidence that any frontend or backend feature exists in FREDL.

## Contents

| File | Purpose |
|---|---|
| `fredl-manual-prototype-v0.8.html` | The prototype: one self-contained HTML file with inline CSS and plain JavaScript |
| `README.md` | This document |

## Version and provenance

- **Version.** The file labels itself `Version 0.8` in the navigation sidebar
  and in the book dialog. The document title is `FREDL — manual prototype`.
- **Provenance.** The prototype was recovered in December 2026 from a local
  copy that had never been under version control. It was copied into the
  repository byte for byte, with no edits.
- **Earlier screenshots.** The screenshots in `docs/assets/readme/` show
  earlier sessions of the prototype. They do not confirm how this exact file
  behaves.

### Integrity

| Property | Value |
|---|---|
| SHA-256 | `9466df6d803d1f7f47b225babae0bdb0194c16f6e45747ecad6fd206affe57b5` |
| Size | 54,044 bytes |
| Line count (`wc -l`) | 771 |

To verify the file:

```sh
sha256sum prototype/v0.8/fredl-manual-prototype-v0.8.html
```

Do not edit the HTML file. A fix or redesign belongs in a new version or in
the production frontend, not here.

## Opening the prototype locally

The prototype needs no build step or package installation.

1. **Open the file directly.** Open `fredl-manual-prototype-v0.8.html` in a
   current desktop browser.
2. **Or serve the folder over HTTP.** Run this from the repository root:

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1 --directory prototype/v0.8
   ```

   Then open
   `http://127.0.0.1:8000/fredl-manual-prototype-v0.8.html`.
   `--bind 127.0.0.1` keeps the server reachable from this machine only.
   Press Ctrl+C in the terminal to stop the server.

Data is stored per browser origin. Data saved under `file://` is not visible
under `http://127.0.0.1:8000`, and neither can see data saved by the
prototype in any other environment. How `file://` pages share `localStorage`
depends on the browser.

The page uses the native `<dialog>` element, CSS `color-mix()` and the CSS
`:has()` selector, so an older browser may not display it correctly.

## Functionality confirmed by source inspection

Everything in this section comes from reading the HTML source. It has **not**
been confirmed by running the page in a browser (see
[Testing status](#testing-status)).

### Books

- Add and edit a book: title (required), author, total pages and current
  page. A current page higher than the total is rejected.
- Six CSS-generated cover styles. A cover is chosen when the book is added.
- Reading progress shows as `Not started`, a percentage or `Finished`. If no
  total is given, it shows the current page number.
- The book dialog lists that book's questions as plain text. The list items
  cannot be clicked.
- Deleting a book, after confirmation, also permanently deletes all of its
  notes.

### Saved passages and questions

The source calls each saved question a *note*.

- Fields: book, page, passage (optional), question (required), "why I want to
  come back" (optional) and a return interval chosen per question from 3, 7,
  10, 14 or 21 days (10 by default).
- Editing a note **overwrites** its fields. Earlier wordings of the question
  are not kept.
- `New question from this` creates a child question linked to its parent.
- The `Saved passages` view filters by `Open`, `Closed` or `All`. `Closed`
  covers both answered and dropped questions.
- There is no search.

### Returning to a question

- `Return later` lists open questions that are due today or overdue, plus the
  next five upcoming questions. The navigation shows a due count, and a side
  panel shows up to three due questions.
- There are two kinds of return. A *prompted* return (`Return to it`) is
  offered once a question is due. A *self-initiated* return (`I came back on
  my own`) is offered before it is due.
- Each return records one of six reactions:

  | Reaction | Status after the return | Text | Next due date |
  |---|---|---|---|
  | I still think so | open | optional | reset by a chosen interval |
  | I understand it better now | open | optional | reset by a chosen interval |
  | I think differently now | open | required | reset by a chosen interval |
  | I want to reread this | open | none | unchanged |
  | I found my answer | `resolved` (shown as "Answered") | optional | none |
  | Not interested anymore | `dropped` | none | none |

- A question card shows a dated history of the question: when it was saved,
  its returns, free-form `Add to history` entries and its child questions.

### Reading stats

- Six figures: passages saved, prompted returns, self-initiated returns, the
  share of returns where the question still mattered, the share of returns
  with an action, and questions overdue by more than three days.
- A table with one row for each week since the experiment start date. It
  has five columns: `Week` (number and date range), `Saved` (passages saved
  that week), `Returns` (prompted and self-initiated returns), `On my own`
  (self-initiated returns) and `Still mattered` (share of that week's returns
  not marked `Not interested anymore`). The other KPI figures are not broken
  down by week.
- "Still mattered" counts every return not marked `Not interested anymore`,
  so answered questions are included.

### Experiment

- Fields for a hypothesis, start date, length in weeks, reminder method and
  three success criteria with targets.
- `Lock criteria and start` locks the fields. Unlocking them asks for a reason
  and adds a dated entry to the criteria change history.

### Export

- `Export data` shows the full state as JSON in a text box, with a `Copy`
  button.
- There is no file download and no import.

### Presentation and accessibility

- Responsive layout with breakpoints at 1100 px and 760 px.
- A dark theme that follows the operating system's colour-scheme setting.
  CSS rules for a manual theme override (`data-theme`) exist, but no control
  sets them.
- Native `<dialog>` elements, `aria-current` on the active section,
  `:focus-visible` outlines and support for `prefers-reduced-motion`.
- User text is HTML-escaped before rendering.

## Storage behavior

### Browser `localStorage`

- All state is a single JSON object under the key `fredl-proto-v1`. It holds
  books, notes with their returns and history entries, the experiment and a
  `savedAt` timestamp.
- Every change tries to write the whole object to `localStorage`.
  `writeLocal()` catches any storage error and ignores it, for example when
  the quota is exceeded or storage is blocked.
- With no other storage available, the status line then reads
  `Saved in this browser only`, whether or not the write succeeded. The
  displayed save status does not guarantee that the data was stored.

### Claude artifact runtime storage

The prototype also contains code for the storage API of the Claude artifact
runtime (`window.claude`). It only runs when the page is opened inside that
runtime.

- If `window.claude.use` exists, the page requests the `db` and `user`
  capabilities and stores the state in the document
  `data/users/<user id>/fredl`. The user id is read at runtime and is not
  written in the file.
- **On startup:** the remote copy replaces local data if there is no local
  data or the remote copy is at least as recent (by `savedAt`). Otherwise the
  local copy is uploaded. Whichever copy is newer wins; the older copy is not
  merged in and is discarded.
- **On save:** saves are delayed by 600 ms. A save that fails because the
  service is unavailable is retried. Any other failure switches the page back
  to browser-only storage.
- **When the tab becomes visible again:** the page reloads the remote copy and
  adopts it if it is newer.
- **Outside that runtime:** `window.claude` is not defined, and the page uses
  `localStorage` only.

Data saved inside the Claude artifact runtime cannot be read by a local copy
of the file. The only way to move it is to copy the JSON export by hand. The
prototype cannot import that JSON back.

## External requests and privacy

- The page loads the `Lato` and `Source Serif 4` fonts from Google Fonts
  (`fonts.googleapis.com` and `fonts.gstatic.com`). It also preconnects to
  both hosts.
- **Privacy:** opening the page can make the browser contact Google's
  servers. Whether a request happens depends on the browser cache, network
  availability and browser settings, such as content or tracker blocking.
  When a request does happen, Google receives the user's IP address and the
  request metadata the browser normally sends, such as the User-Agent.
- No user content is sent in these requests. The page makes no other
  network requests, except storage calls inside the Claude artifact runtime.
- Offline, or with these hosts blocked, the page falls back to local fonts
  (Georgia, Times New Roman, Helvetica Neue, Arial).
- The file contains no personal records, credentials or API keys. Its
  placeholder text is generic.

## Known defects

FE-000 identified these defects by reading the source. They are recorded here
and deliberately left unfixed, so the HTML stays an unchanged baseline. None
has been reproduced in a browser.

1. **Data loss after corrupted local data.** If the stored JSON cannot be
   parsed, `readLocal()` returns `null`. The page then starts with an empty
   state, and the first save overwrites the unreadable data.
2. **No validation of individual records.** `normalize()` checks only the
   top-level structure. A return with an unknown `reaction` value makes the
   history timeline throw an error, because `REACT[r.reaction]` is undefined.
3. **Closed questions cannot be reopened.** Once a question is answered or
   dropped, no control changes its status back to open.
4. **No reason when dropping a question.** `Not interested anymore` closes a
   question without offering a field for a reason. Separately, an empty reason
   when unlocking experiment criteria is stored as the literal text
   `no reason given` instead of being recorded as missing.
5. **Orphaned child questions.** Deleting a parent question leaves its
   children with a dangling `parentId`, and their `Born from` link silently
   disappears.
6. **Numeric limits are not enforced.** Both forms use `novalidate`, so the
   browser does not enforce the `min` and `max` attributes. A note's page
   number accepts negative and over-limit values. A book's total page count
   above 5000 is accepted. A negative total is rejected only indirectly,
   because the current page cannot be higher than the total.

7. **Silent storage-write failure and misleading save status.**
   `writeLocal()` swallows every `localStorage` error, and `persist()` sets
   the status to `Saved in this browser only` regardless of the result. When
   writing fails, the user sees a save confirmation, but nothing has been
   stored, and the data is lost when the page is closed.

## Testing status

No browser test has been run on this file. That includes manual runs,
automated end-to-end tests and accessibility audits. The behavior described in
this document is **source-confirmed only**. Treat it as unverified until it
has been confirmed in a browser.

## Relation to current product decisions

Later product decisions, including PD-010, describe behavior that v0.8 does
**not** implement. Examples are reopening closed questions, keeping earlier
wordings of a question and recording why a question was dropped. Those
decisions are plans and are not part of this prototype.
