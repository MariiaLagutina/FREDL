// A reusable view of one page of a local PDF, rendered by React-PDF on top of
// Mozilla's PDF.js: the original page on a canvas, a selectable text layer and
// the annotation layer (links).
//
// The component is controlled. Its owner keeps the file, the page number and
// the zoom, and decides which controls to show; this component has no
// toolbar. It knows nothing about questions, thoughts, storage, retrieval or
// indexing.
//
// The file is read in the browser and handed to the PDF.js worker. It is not
// uploaded, stored or sent anywhere. To replace a document, give the
// component a new `key` together with the new file: React-PDF then destroys
// the previous PDF.js loading task and document.

import { useEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs, type DocumentProps } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import { pdfRuntimeAssetUrls } from './pdfRuntimeAssets.ts'
import { classifyPdfLoadError, pdfLoadFailure, type PdfLoadFailure } from './pdfViewerModel.ts'

// React-PDF's own module sets a default worker path, so the worker must be
// configured in the module that renders <Document> (React-PDF documentation,
// "Configure PDF.js worker"). Vite emits the worker of the installed
// pdfjs-dist as a hashed local asset below the application base path.
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()

// Created once: a new options object would make React-PDF reload the document.
const DOCUMENT_OPTIONS: NonNullable<DocumentProps['options']> = {
  ...pdfRuntimeAssetUrls(import.meta.env.BASE_URL, document.baseURI),
}

export interface PdfDocumentSummary {
  /** Number of physical pages in the file. */
  readonly pageCount: number
}

export interface PdfViewerProps {
  /** The local PDF chosen by the user. */
  readonly file: Blob
  /** Physical page number, from 1. */
  readonly pageNumber: number
  /** Zoom factor; 1 is the page size defined in the PDF. */
  readonly scale: number
  /** Accessible name of the rendered page region. */
  readonly label: string
  readonly onLoad: (summary: PdfDocumentSummary) => void
  readonly onLoadFailure: (failure: PdfLoadFailure) => void
  /** Called when the user follows a link to another page of the same document. */
  readonly onNavigate: (pageNumber: number) => void
}

export function PdfViewer({ file, pageNumber, scale, label, onLoad, onLoadFailure, onNavigate }: PdfViewerProps) {
  const [pageError, setPageError] = useState<{ pageNumber: number; detail: string } | null>(null)

  // React-PDF keeps the link handler of the first render, so links must call
  // the latest onNavigate through a ref rather than a captured callback.
  const onNavigateRef = useRef(onNavigate)
  useEffect(() => {
    onNavigateRef.current = onNavigate
  }, [onNavigate])

  return (
    <div className="pdf-viewer" role="region" aria-label={label}>
      <Document
        file={file}
        options={DOCUMENT_OPTIONS}
        suspense={false}
        loading={<p className="pdf-viewer__status">Loading document…</p>}
        // The owner shows load failures; the document area stays empty.
        error={null}
        noData={null}
        externalLinkTarget="_blank"
        externalLinkRel="noopener noreferrer nofollow"
        onLoadSuccess={(pdf) => onLoad({ pageCount: pdf.numPages })}
        onLoadError={(error) => onLoadFailure(classifyPdfLoadError(error))}
        onSourceError={(error) => onLoadFailure(pdfLoadFailure('unknown', error.message))}
        // No password prompt: the load stays pending until the owner replaces
        // or closes the document, which destroys the loading task.
        onPassword={() => onLoadFailure(pdfLoadFailure('password'))}
        onItemClick={({ pageNumber: target }) => onNavigateRef.current(target)}
      >
        <Page
          pageNumber={pageNumber}
          scale={scale}
          renderTextLayer
          renderAnnotationLayer
          loading={<p className="pdf-viewer__status">Rendering page {pageNumber}…</p>}
          error={null}
          onLoadSuccess={() => setPageError(null)}
          onLoadError={(error) => setPageError({ pageNumber, detail: error.message })}
          onRenderError={(error) => setPageError({ pageNumber, detail: error.message })}
        />
      </Document>
      {pageError !== null && pageError.pageNumber === pageNumber && (
        <p className="pdf-viewer__page-error" role="alert">
          Page {pageError.pageNumber} could not be rendered. ({pageError.detail})
        </p>
      )}
    </div>
  )
}
