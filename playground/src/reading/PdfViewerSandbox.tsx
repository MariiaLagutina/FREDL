// Temporary technical surface for FE-READING.1: open a local PDF and check
// that PdfViewer renders it. It is reached only through "?pdf-viewer" and is
// loaded on demand, so PDF.js is not part of the My questions page.
//
// This is not the Reading workspace. Its plain toolbar exists only to
// exercise the viewer and is expected to be replaced by the Reading design.
// Nothing here reads or writes questions, thoughts or browser storage.

import { useState, type ChangeEvent, type FormEvent } from 'react'
import { PdfViewer } from './PdfViewer.tsx'
import {
  canZoomIn,
  canZoomOut,
  clampPage,
  DEFAULT_ZOOM,
  formatFileSize,
  formatZoom,
  looksLikePdfFile,
  parsePageInput,
  pdfLoadFailure,
  zoomIn,
  zoomOut,
  type PdfLoadFailure,
} from './pdfViewerModel.ts'
import './pdfViewerSandbox.css'

/** One opened file. A new id is used for every selection, even of the same file. */
interface OpenedDocument {
  readonly id: number
  readonly file: File
  readonly pageCount: number | null
  readonly failure: PdfLoadFailure | null
}

let nextDocumentId = 1

export default function PdfViewerSandbox() {
  const [opened, setOpened] = useState<OpenedDocument | null>(null)
  const [rejected, setRejected] = useState<{ name: string; failure: PdfLoadFailure } | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [pageDraft, setPageDraft] = useState('1')
  const [pageInputError, setPageInputError] = useState<string | null>(null)
  const [scale, setScale] = useState(DEFAULT_ZOOM)

  const pageCount = opened?.failure === null ? opened.pageCount : null

  const goToPage = (target: number) => {
    if (pageCount === null) {
      return
    }
    const page = clampPage(target, pageCount)
    setPageNumber(page)
    setPageDraft(String(page))
    setPageInputError(null)
  }

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Clear the input so choosing the same file again opens it again.
    event.target.value = ''
    if (file === undefined) {
      return
    }
    setPageNumber(1)
    setPageDraft('1')
    setPageInputError(null)
    setScale(DEFAULT_ZOOM)
    if (!looksLikePdfFile(file)) {
      setOpened(null)
      setRejected({ name: file.name, failure: pdfLoadFailure('not-pdf', file.type) })
      return
    }
    setRejected(null)
    setOpened({ id: nextDocumentId++, file, pageCount: null, failure: null })
  }

  const submitPage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pageCount === null) {
      return
    }
    const result = parsePageInput(pageDraft, pageCount)
    if (result.status === 'invalid') {
      setPageInputError(result.message)
      return
    }
    goToPage(result.pageNumber)
  }

  const updateOpened = (id: number, change: Partial<Pick<OpenedDocument, 'pageCount' | 'failure'>>) => {
    // Ignore late callbacks from a document that has already been replaced.
    setOpened((current) => (current?.id === id ? { ...current, ...change } : current))
  }

  const failure = rejected?.failure ?? opened?.failure ?? null
  const status =
    opened === null
      ? 'No document is open.'
      : opened.failure !== null
        ? `Could not open ${opened.file.name}.`
        : opened.pageCount === null
          ? `Opening ${opened.file.name}…`
          : `${opened.file.name}: ${opened.pageCount} ${opened.pageCount === 1 ? 'page' : 'pages'}.`

  return (
    <div className="pdf-sandbox">
      <header className="pdf-sandbox__header">
        <div>
          <h1 className="pdf-sandbox__title">Technical PDF viewer</h1>
          <p className="pdf-sandbox__note">
            Temporary verification surface for the React-PDF integration. This is not the Reading workspace. The
            file you choose stays in this browser tab: it is not uploaded or saved.
          </p>
        </div>
        <a className="pdf-sandbox__back" href={import.meta.env.BASE_URL}>
          Back to My questions
        </a>
      </header>

      <div className="pdf-sandbox__toolbar" role="toolbar" aria-label="Viewer controls">
        <label className="pdf-sandbox__file">
          <span>Open a local PDF</span>
          <input type="file" accept="application/pdf,.pdf" onChange={chooseFile} />
        </label>

        <div className="pdf-sandbox__group" aria-label="Pages">
          <button type="button" onClick={() => goToPage(pageNumber - 1)} disabled={pageCount === null || pageNumber <= 1}>
            Previous
          </button>
          <form className="pdf-sandbox__page-form" onSubmit={submitPage} noValidate>
            <label htmlFor="pdf-sandbox-page">Page</label>
            <input
              id="pdf-sandbox-page"
              inputMode="numeric"
              autoComplete="off"
              size={4}
              value={pageDraft}
              disabled={pageCount === null}
              aria-invalid={pageInputError !== null}
              aria-describedby={pageInputError === null ? undefined : 'pdf-sandbox-page-error'}
              onChange={(event) => setPageDraft(event.target.value)}
            />
            <span>of {pageCount ?? '–'}</span>
            <button type="submit" disabled={pageCount === null}>
              Go
            </button>
          </form>
          <button
            type="button"
            onClick={() => goToPage(pageNumber + 1)}
            disabled={pageCount === null || pageNumber >= pageCount}
          >
            Next
          </button>
        </div>

        <div className="pdf-sandbox__group" aria-label="Zoom">
          <button
            type="button"
            onClick={() => setScale(zoomOut)}
            disabled={pageCount === null || !canZoomOut(scale)}
            aria-label="Zoom out"
          >
            −
          </button>
          <output className="pdf-sandbox__zoom" aria-label="Zoom level">
            {formatZoom(scale)}
          </output>
          <button
            type="button"
            onClick={() => setScale(zoomIn)}
            disabled={pageCount === null || !canZoomIn(scale)}
            aria-label="Zoom in"
          >
            +
          </button>
          <button type="button" onClick={() => setScale(DEFAULT_ZOOM)} disabled={pageCount === null || scale === DEFAULT_ZOOM}>
            Reset
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setOpened(null)
            setRejected(null)
          }}
          disabled={opened === null && rejected === null}
        >
          Close document
        </button>
      </div>

      {pageInputError !== null && (
        <p id="pdf-sandbox-page-error" className="pdf-sandbox__input-error" role="alert">
          {pageInputError}
        </p>
      )}

      <p className="pdf-sandbox__status" role="status">
        {status}
        {opened !== null && <span className="pdf-sandbox__size"> ({formatFileSize(opened.file.size)})</span>}
      </p>

      {failure !== null && (
        <div className="pdf-sandbox__failure" role="alert">
          <p>{failure.message}</p>
          {failure.detail !== '' && <p className="pdf-sandbox__failure-detail">Technical detail: {failure.detail}</p>}
        </div>
      )}

      {opened !== null && opened.failure === null && (
        <div className="pdf-sandbox__canvas">
          <PdfViewer
            key={opened.id}
            file={opened.file}
            pageNumber={pageNumber}
            scale={scale}
            label={`Page ${pageNumber} of ${opened.file.name}`}
            onLoad={({ pageCount: count }) => updateOpened(opened.id, { pageCount: count })}
            onLoadFailure={(loadFailure) => updateOpened(opened.id, { failure: loadFailure })}
            onNavigate={goToPage}
          />
        </div>
      )}
    </div>
  )
}
