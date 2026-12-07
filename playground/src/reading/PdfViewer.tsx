// A reusable view of a local PDF, rendered by React-PDF on top of Mozilla's
// PDF.js: original pages on canvas, a selectable text layer and the annotation
// layer (links).
//
// The component is controlled. Its owner keeps the file, the page number, the
// reading mode and the zoom, and decides which controls to show; this
// component has no toolbar. It knows nothing about questions, thoughts,
// storage, retrieval or indexing.
//
// The file is read in the browser and handed to the PDF.js worker. It is not
// uploaded, stored or sent anywhere. To replace a document, give the
// component a new `key` together with the new file: React-PDF then destroys
// the previous PDF.js loading task and document.

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Document, Page, pdfjs, type DocumentProps } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import { pdfRuntimeAssetUrls } from './pdfRuntimeAssets.ts'
import { classifyPdfLoadError, pdfLoadFailure, type PdfLoadFailure } from './pdfViewerModel.ts'
import {
  computeContinuousWindow,
  spreadPages,
  type PageMetrics,
  type ReadingMode,
} from './readingLayoutModel.ts'

// React-PDF's own module sets a default worker path, so the worker must be
// configured in the module that renders <Document> (React-PDF documentation,
// "Configure PDF.js worker"). Vite emits the worker of the installed
// pdfjs-dist as a hashed local asset below the application base path.
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()

// Created once: a new options object would make React-PDF reload the document.
const DOCUMENT_OPTIONS: NonNullable<DocumentProps['options']> = {
  ...pdfRuntimeAssetUrls(import.meta.env.BASE_URL, document.baseURI),
}

const DEFAULT_SLOT_METRICS: PageMetrics = { width: 612, height: 792 }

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
  /** Single-page or two-page spread layout; defaults to single. */
  readonly mode?: ReadingMode
  /** Enables windowed continuous vertical scrolling in single-page mode. */
  readonly continuous?: boolean
  /** Total physical page count once loaded, used for spreads and continuous scroll. */
  readonly pageCount?: number
  /** Unscaled page dimensions used to size unmounted continuous-scroll slots. */
  readonly pageMetrics?: PageMetrics | null
  /** Available inner stage height in px, used to centre pages in Fit page mode. */
  readonly fitPageRowHeight?: number | null
  /** Vertical gap in px between pages in Single page continuous mode. */
  readonly continuousGap?: number
  /** Scroll container used as IntersectionObserver root in continuous-scroll mode. */
  readonly scrollContainerRef?: RefObject<HTMLElement | null>
  /** Explicit navigation signal counter so continuous mode scrolls when requested. */
  readonly navigationRequestId?: number
  readonly onLoad: (summary: PdfDocumentSummary) => void
  readonly onLoadFailure: (failure: PdfLoadFailure) => void
  /** Called when the user follows a link to another page of the same document. */
  readonly onNavigate: (pageNumber: number) => void
  readonly onPageMetrics?: (metrics: PageMetrics) => void
  readonly onVisiblePageChange?: (pageNumber: number) => void
}

export function PdfViewer({
  file,
  pageNumber,
  scale,
  label,
  mode = 'single',
  continuous = false,
  pageCount = 0,
  pageMetrics = null,
  fitPageRowHeight = null,
  continuousGap = 20,
  scrollContainerRef,
  navigationRequestId = 0,
  onLoad,
  onLoadFailure,
  onNavigate,
  onPageMetrics,
  onVisiblePageChange,
}: PdfViewerProps) {
  const [pageError, setPageError] = useState<{ pageNumber: number; detail: string } | null>(null)
  const [anchorPage, setAnchorPage] = useState(pageNumber)
  const slotRefs = useRef<Map<number, HTMLDivElement>>(new Map())

  // React-PDF keeps the link handler of the first render, so links must call
  // the latest onNavigate through a ref rather than a captured callback.
  const onNavigateRef = useRef(onNavigate)
  const onVisiblePageChangeRef = useRef(onVisiblePageChange)
  useEffect(() => {
    onNavigateRef.current = onNavigate
  }, [onNavigate])
  useEffect(() => {
    onVisiblePageChangeRef.current = onVisiblePageChange
  }, [onVisiblePageChange])

  const useContinuousSingle = mode === 'single' && continuous && pageCount > 0

  // Preserve reading position when explicitly navigating or when mode/scale changes.
  const pageNumberRef = useRef(pageNumber)
  pageNumberRef.current = pageNumber
  const suppressScrollSyncUntilRef = useRef(0)

  useLayoutEffect(() => {
    if (!useContinuousSingle) {
      return
    }
    const targetPage = pageNumberRef.current
    setAnchorPage(targetPage)
    const target = slotRefs.current.get(targetPage)
    if (target !== undefined) {
      suppressScrollSyncUntilRef.current = Date.now() + 150
      target.scrollIntoView({
        block: fitPageRowHeight !== null ? 'center' : 'start',
        behavior: 'auto',
      })
    }
  }, [useContinuousSingle, scale, pageCount, navigationRequestId, fitPageRowHeight])

  // Track which page slot is most visible in continuous mode.
  useEffect(() => {
    if (!useContinuousSingle) {
      return
    }
    const root = scrollContainerRef?.current ?? null
    const ratios = new Map<number, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        if (Date.now() < suppressScrollSyncUntilRef.current) {
          return
        }
        for (const entry of entries) {
          const el = entry.target as HTMLElement
          const rawPage = el.dataset['page']
          const p = rawPage !== undefined ? Number(rawPage) : NaN
          if (Number.isFinite(p)) {
            ratios.set(p, entry.isIntersecting ? entry.intersectionRatio : 0)
          }
        }
        let bestPage = -1
        let bestRatio = 0
        for (const [p, ratio] of ratios) {
          if (ratio > bestRatio) {
            bestRatio = ratio
            bestPage = p
          }
        }
        if (bestPage >= 1) {
          setAnchorPage(bestPage)
          onVisiblePageChangeRef.current?.(bestPage)
        }
      },
      { root, threshold: [0, 0.25, 0.5, 0.75, 1] },
    )

    for (const el of slotRefs.current.values()) {
      observer.observe(el)
    }
    return () => observer.disconnect()
  }, [useContinuousSingle, pageCount, scale, scrollContainerRef])

  const continuousWindow = useContinuousSingle
    ? computeContinuousWindow(anchorPage, pageCount, 2)
    : { start: 1, end: 0 }

  const spread = useContinuousSingle
    ? []
    : spreadPages(pageNumber, pageCount > 0 ? pageCount : pageNumber, mode)

  const slotDims = pageMetrics ?? DEFAULT_SLOT_METRICS
  const slotWidth = Math.round(slotDims.width * scale)
  const slotHeight = Math.round(slotDims.height * scale)

  const renderPage = (pageNum: number) => (
    <div key={pageNum} className="pdf-viewer__page-frame">
      <Page
        pageNumber={pageNum}
        scale={scale}
        renderTextLayer
        renderAnnotationLayer
        loading={<p className="pdf-viewer__status">Rendering page {pageNum}…</p>}
        error={null}
        onLoadSuccess={(page) => {
          setPageError(null)
          if (pageNum === pageNumberRef.current) {
            onPageMetrics?.({ width: page.originalWidth, height: page.originalHeight })
          }
        }}
        onLoadError={(error) => setPageError({ pageNumber: pageNum, detail: error.message })}
        onRenderError={(error) => setPageError({ pageNumber: pageNum, detail: error.message })}
      />
    </div>
  )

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
        {useContinuousSingle ? (
          <div className="pdf-viewer__continuous" style={{ gap: `${continuousGap}px` }}>
            {Array.from({ length: pageCount }, (_, index) => {
              const p = index + 1
              const inWindow = p >= continuousWindow.start && p <= continuousWindow.end
              const rowStyle =
                fitPageRowHeight !== null
                  ? { minHeight: `${fitPageRowHeight}px`, alignItems: 'center' as const }
                  : inWindow
                    ? undefined
                    : { width: `${slotWidth}px`, height: `${slotHeight}px` }
              return (
                <div
                  key={p}
                  data-page={p}
                  ref={(el) => {
                    if (el !== null) {
                      slotRefs.current.set(p, el)
                    } else {
                      slotRefs.current.delete(p)
                    }
                  }}
                  className="pdf-viewer__row"
                  style={rowStyle}
                >
                  {inWindow ? (
                    renderPage(p)
                  ) : (
                    <div
                      className="pdf-viewer__page-slot"
                      style={{ width: `${slotWidth}px`, height: `${slotHeight}px` }}
                    />
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div className={mode === 'two-page' ? 'pdf-viewer__spread' : 'pdf-viewer__single'}>
            {spread.map((p) => renderPage(p))}
          </div>
        )}
      </Document>
      {pageError !== null && (
        <p className="pdf-viewer__page-error" role="alert">
          Page {pageError.pageNumber} could not be rendered. ({pageError.detail})
        </p>
      )}
    </div>
  )
}
