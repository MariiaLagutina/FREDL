// RW.0–2 Reading workspace.
// Two reading modes:
//   - Single page: continuous vertical scrolling with warm beige page gaps
//   - Two pages: complete book spreads with discrete spread-by-spread navigation
// Defaults to Single page and Fit page when no saved preference exists,
// preserves reading location across mode/zoom/sidebar/section changes, and
// restores the last reading location when reopening a document.

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react'
import readingRetrieverUrl from '../../../assets/brand/illustrations/reading-retriever.webp'
import {
  BookmarkIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HighlightIcon,
  NoteIcon,
  PanelRightIcon,
  PositionIcon,
  QuestionMarkIcon,
  ReturnLaterIcon,
  SidebarIcon,
  ThoughtIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '../icons.tsx'
import { PdfViewer } from './PdfViewer.tsx'
import {
  canZoomIn,
  canZoomOut,
  clampPage,
  DEFAULT_ZOOM,
  formatZoom,
  looksLikePdfFile,
  parsePageInput,
  pdfLoadFailure,
  zoomIn,
  zoomOut,
  type PdfLoadFailure,
} from './pdfViewerModel.ts'
import {
  computeContinuousPageGap,
  formatSpreadRange,
  resolveEffectiveScale,
  sameDimensions,
  spreadPages,
  stepPage,
  type PageMetrics,
  type ReadingMode,
  type StageSize,
  type ZoomMode,
} from './readingLayoutModel.ts'
import './readingWorkspace.css'

interface ReadingWorkspaceProps {
  readonly active: boolean
  readonly sidebarCollapsed: boolean
  readonly sidebarId: string
  readonly onToggleSidebar: () => void
}

interface OpenedDocument {
  readonly id: number
  readonly file: File
  readonly pageCount: number | null
  readonly failure: PdfLoadFailure | null
}

type PanelSectionId =
  | 'position'
  | 'bookmarks'
  | 'highlights'
  | 'notes'
  | 'questions'
  | 'thoughts'
  | 'return-later'

const FUTURE_SECTIONS: readonly {
  readonly id: Exclude<PanelSectionId, 'position'>
  readonly label: string
  readonly icon: () => ReactNode
}[] = [
  { id: 'bookmarks', label: 'Bookmarks', icon: () => <BookmarkIcon /> },
  { id: 'highlights', label: 'Highlights', icon: () => <HighlightIcon /> },
  { id: 'notes', label: 'Notes', icon: () => <NoteIcon /> },
  { id: 'questions', label: 'Questions', icon: () => <QuestionMarkIcon /> },
  { id: 'thoughts', label: 'Thoughts', icon: () => <ThoughtIcon /> },
  { id: 'return-later', label: 'Return later', icon: () => <ReturnLaterIcon /> },
]

let nextDocumentId = 1

// Includes breathing room for page borders and vertical scrollbar so fit modes avoid oscillation.
const STAGE_HORIZONTAL_RESERVE = 76
const STAGE_VERTICAL_RESERVE = 56
const WHEEL_SPREAD_COOLDOWN_MS = 350
const WHEEL_MIN_DELTA = 12
const MIN_ILLUSTRATION_SPACE_PX = 140

const PREFERENCES_KEY = 'fredl:reading-preferences'

interface ReadingPreferences {
  readonly readingMode: ReadingMode
  readonly zoomMode: ZoomMode
}

function loadPreferences(): ReadingPreferences {
  try {
    const raw = globalThis.localStorage?.getItem(PREFERENCES_KEY)
    if (raw === null || raw === undefined) {
      return { readingMode: 'single', zoomMode: 'fit-page' }
    }
    const parsed = JSON.parse(raw) as Partial<ReadingPreferences>
    const readingMode: ReadingMode =
      parsed.readingMode === 'two-page' ? 'two-page' : 'single'
    const zoomMode: ZoomMode =
      parsed.zoomMode === 'fit-width' || parsed.zoomMode === 'custom'
        ? parsed.zoomMode
        : 'fit-page'
    return { readingMode, zoomMode }
  } catch {
    return { readingMode: 'single', zoomMode: 'fit-page' }
  }
}

function savePreferences(prefs: ReadingPreferences): void {
  try {
    globalThis.localStorage?.setItem(PREFERENCES_KEY, JSON.stringify(prefs))
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

function positionStorageKey(file: File): string {
  return `fredl:reading-position:${file.name}:${file.size}`
}

function loadSavedPosition(file: File): number | null {
  try {
    const raw = globalThis.localStorage?.getItem(positionStorageKey(file))
    if (raw === null || raw === undefined) {
      return null
    }
    const parsed = Number(raw)
    return Number.isInteger(parsed) && parsed >= 1 ? parsed : null
  } catch {
    return null
  }
}

function saveReadingPosition(file: File, pageNumber: number): void {
  try {
    globalThis.localStorage?.setItem(positionStorageKey(file), String(pageNumber))
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

export default function ReadingWorkspace({
  active,
  sidebarCollapsed,
  sidebarId,
  onToggleSidebar,
}: ReadingWorkspaceProps) {
  const [initialPrefs] = useState<ReadingPreferences>(() => loadPreferences())

  const [opened, setOpened] = useState<OpenedDocument | null>(null)
  const [rejected, setRejected] = useState<{ name: string; failure: PdfLoadFailure } | null>(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [pageDraft, setPageDraft] = useState('1')
  const [pageInputError, setPageInputError] = useState<string | null>(null)
  const [navigationRequestId, setNavigationRequestId] = useState(0)

  const [readingMode, setReadingMode] = useState<ReadingMode>(initialPrefs.readingMode)
  const [zoomMode, setZoomMode] = useState<ZoomMode>(initialPrefs.zoomMode)
  const [customScale, setCustomScale] = useState(DEFAULT_ZOOM)
  const [pageMetrics, setPageMetrics] = useState<PageMetrics | null>(null)
  const [stageSize, setStageSize] = useState<StageSize | null>(null)
  const [panelOpen, setPanelOpen] = useState(true)

  const [lastReadingPosition, setLastReadingPosition] = useState<number>(1)
  const [previousPosition, setPreviousPosition] = useState<number | null>(null)
  const [expandedSections, setExpandedSections] = useState<Readonly<Record<PanelSectionId, boolean>>>({
    position: true,
    bookmarks: false,
    highlights: false,
    notes: false,
    questions: false,
    thoughts: false,
    'return-later': false,
  })

  const stageRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLElement>(null)
  const panelSectionsRef = useRef<HTMLDivElement>(null)
  const [illustrationSpace, setIllustrationSpace] = useState(0)
  const pendingRestorePageRef = useRef<number | null>(null)
  const wheelCooldownUntilRef = useRef(0)
  const panelId = useId()
  const pageInputId = useId()

  useEffect(() => {
    savePreferences({ readingMode, zoomMode })
  }, [readingMode, zoomMode])

  useEffect(() => {
    const stage = stageRef.current
    if (stage === null) {
      return
    }
    const updateSize = () => {
      if (stage.clientWidth === 0 || stage.clientHeight === 0) {
        return
      }
      const next: StageSize = {
        width: Math.max(1, stage.clientWidth - STAGE_HORIZONTAL_RESERVE),
        height: Math.max(1, stage.clientHeight - STAGE_VERTICAL_RESERVE),
      }
      setStageSize((current) => (sameDimensions(current, next) ? current : next))
    }
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const panel = panelRef.current
    const sections = panelSectionsRef.current
    if (panel === null || sections === null || !active || !panelOpen) {
      return
    }
    const measure = () => {
      const available = panel.clientHeight - sections.offsetHeight - 16
      setIllustrationSpace(available >= MIN_ILLUSTRATION_SPACE_PX ? available : 0)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(panel)
    observer.observe(sections)
    return () => observer.disconnect()
  }, [active, panelOpen, opened, expandedSections])

  const pageCount = opened?.failure === null ? opened.pageCount : null
  const canNavigate = pageCount !== null && pageCount > 0

  useEffect(() => {
    if (pageCount !== null && pageCount > 0 && readingMode === 'two-page') {
      setPageDraft(formatSpreadRange(pageNumber, pageCount))
    } else {
      setPageDraft(String(pageNumber))
    }
  }, [pageNumber, pageCount, readingMode])

  const effectiveScale = resolveEffectiveScale(
    zoomMode,
    customScale,
    pageMetrics,
    stageSize,
    readingMode,
  )

  const continuousGap = computeContinuousPageGap(
    zoomMode,
    (pageMetrics?.height ?? 792) * effectiveScale,
    stageSize?.height ?? 0,
  )

  const recordPosition = (file: File, page: number) => {
    setLastReadingPosition(page)
    saveReadingPosition(file, page)
  }

  const goToPage = (target: number, rememberPrevious = false) => {
    if (pageCount === null || opened === null) {
      return
    }
    const page = clampPage(target, pageCount)
    if (rememberPrevious && page !== pageNumber) {
      setPreviousPosition(pageNumber)
    }
    setPageNumber(page)
    setPageDraft(String(page))
    setPageInputError(null)
    setNavigationRequestId((id) => id + 1)
    recordPosition(opened.file, page)
  }

  // Keyboard spread navigation in Two pages mode.
  const pageNumberRef = useRef(pageNumber)
  pageNumberRef.current = pageNumber
  const pageCountRef = useRef(pageCount)
  pageCountRef.current = pageCount

  useEffect(() => {
    if (!active || readingMode !== 'two-page' || !canNavigate) {
      return
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target !== null &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return
      }
      const total = pageCountRef.current
      if (total === null || total < 1) {
        return
      }
      if (event.key === 'ArrowRight' || event.key === 'PageDown') {
        event.preventDefault()
        goToPage(stepPage(pageNumberRef.current, total, 1, 'two-page'))
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault()
        goToPage(stepPage(pageNumberRef.current, total, -1, 'two-page'))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  })

  const chooseFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) {
      return
    }
    setPageNumber(1)
    setPageDraft('1')
    setPageInputError(null)
    setPageMetrics(null)
    setNavigationRequestId(0)
    setPreviousPosition(null)
    if (!looksLikePdfFile(file)) {
      pendingRestorePageRef.current = null
      setOpened(null)
      setRejected({ name: file.name, failure: pdfLoadFailure('not-pdf', file.type) })
      return
    }
    setRejected(null)
    const remembered = loadSavedPosition(file)
    pendingRestorePageRef.current = remembered
    setLastReadingPosition(remembered ?? 1)
    setOpened({ id: nextDocumentId++, file, pageCount: null, failure: null })
  }

  const handleDocumentLoad = (docId: number, file: File, totalPages: number) => {
    updateOpened(docId, { pageCount: totalPages })
    const restored = pendingRestorePageRef.current
    pendingRestorePageRef.current = null
    if (restored !== null && totalPages > 0) {
      const target = clampPage(restored, totalPages)
      setPageNumber(target)
      setPageDraft(String(target))
      setLastReadingPosition(target)
      saveReadingPosition(file, target)
      setNavigationRequestId((id) => id + 1)
    }
  }

  const submitPage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pageCount === null) {
      return
    }
    const rangeMatch = pageDraft.trim().match(/^(\d+)\s*[–-]\s*\d+$/)
    const candidate = rangeMatch?.[1] ?? pageDraft
    const result = parsePageInput(candidate, pageCount)
    if (result.status === 'invalid') {
      setPageInputError(result.message)
      return
    }
    goToPage(result.pageNumber)
  }

  const updateOpened = (id: number, change: Partial<Pick<OpenedDocument, 'pageCount' | 'failure'>>) => {
    setOpened((current) => (current?.id === id ? { ...current, ...change } : current))
  }

  const stepZoom = (direction: -1 | 1) => {
    const next = direction === 1 ? zoomIn(effectiveScale) : zoomOut(effectiveScale)
    setZoomMode('custom')
    setCustomScale(next)
  }

  const toggleSection = (sectionId: PanelSectionId) => {
    setExpandedSections((current) => ({ ...current, [sectionId]: !current[sectionId] }))
  }

  // Discrete spread-by-spread wheel navigation in Two pages mode, allowing
  // normal scrolling inside an enlarged spread before turning the spread.
  // Attached with { passive: false } so preventDefault() is valid.
  useEffect(() => {
    const stage = stageRef.current
    if (stage === null || !active || readingMode !== 'two-page' || !canNavigate) {
      return
    }
    const handleWheel = (event: globalThis.WheelEvent) => {
      const total = pageCountRef.current
      if (total === null || total < 1) {
        return
      }
      const verticalScrollable = stage.scrollHeight > stage.clientHeight + 2
      if (verticalScrollable) {
        const atTop = stage.scrollTop <= 2
        const atBottom = stage.scrollTop + stage.clientHeight >= stage.scrollHeight - 2
        if ((event.deltaY > 0 && !atBottom) || (event.deltaY < 0 && !atTop)) {
          return
        }
      }
      if (Math.abs(event.deltaY) < WHEEL_MIN_DELTA) {
        return
      }
      const now = Date.now()
      if (now < wheelCooldownUntilRef.current) {
        event.preventDefault()
        return
      }
      wheelCooldownUntilRef.current = now + WHEEL_SPREAD_COOLDOWN_MS
      event.preventDefault()
      const direction = event.deltaY > 0 ? 1 : -1
      goToPage(stepPage(pageNumberRef.current, total, direction, 'two-page'))
    }
    stage.addEventListener('wheel', handleWheel, { passive: false })
    return () => stage.removeEventListener('wheel', handleWheel)
  })

  const failure = rejected?.failure ?? opened?.failure ?? null
  const hasRenderableDocument = opened !== null && opened.failure === null

  const currentSpread =
    canNavigate && readingMode === 'two-page'
      ? spreadPages(pageNumber, pageCount, 'two-page')
      : [pageNumber]
  const canStepPrev = canNavigate && (currentSpread[0] ?? pageNumber) > 1
  const canStepNext =
    canNavigate && (currentSpread[currentSpread.length - 1] ?? pageNumber) < pageCount

  return (
    <div className="reading-workspace">
      {/* Retained for manual testing and verification until My library is implemented. */}
      <input
        ref={fileInputRef}
        className="reading-file-input"
        type="file"
        accept="application/pdf,.pdf"
        aria-label="Open a local PDF"
        tabIndex={-1}
        onChange={chooseFile}
      />

      <header className="reading-topbar">
        <div className="reading-topbar__left">
          <button
            type="button"
            className="reading-icon-btn"
            aria-expanded={!sidebarCollapsed}
            aria-controls={sidebarId}
            aria-label={sidebarCollapsed ? 'Show navigation sidebar' : 'Hide navigation sidebar'}
            title={sidebarCollapsed ? 'Show navigation' : 'Hide navigation'}
            onClick={onToggleSidebar}
          >
            <SidebarIcon />
          </button>
          <h1 className="reading-title" title={opened !== null ? opened.file.name : 'Reading'}>
            {opened !== null ? opened.file.name : 'Reading'}
          </h1>
        </div>

        <div className="reading-topbar__controls" role="toolbar" aria-label="Reading controls">
          <div className="reading-segmented" role="group" aria-label="Reading mode">
            {(
              [
                ['single', 'Single page'],
                ['two-page', 'Two pages'],
              ] as const
            ).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                className={`reading-segmented__btn${readingMode === mode ? ' reading-segmented__btn--active' : ''}`}
                aria-pressed={readingMode === mode}
                onClick={() => setReadingMode(mode)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="reading-zoom-group" role="group" aria-label="Zoom controls">
            <button
              type="button"
              className="reading-icon-btn"
              aria-label="Zoom out"
              title="Zoom out"
              disabled={!canNavigate || !canZoomOut(effectiveScale)}
              onClick={() => stepZoom(-1)}
            >
              <ZoomOutIcon />
            </button>
            <span className="reading-zoom-readout" aria-label="Zoom level">
              {formatZoom(effectiveScale)}
            </span>
            <button
              type="button"
              className="reading-icon-btn"
              aria-label="Zoom in"
              title="Zoom in"
              disabled={!canNavigate || !canZoomIn(effectiveScale)}
              onClick={() => stepZoom(1)}
            >
              <ZoomInIcon />
            </button>
            <button
              type="button"
              className={`reading-fit-btn${zoomMode === 'fit-width' ? ' reading-fit-btn--active' : ''}`}
              aria-pressed={zoomMode === 'fit-width'}
              disabled={!canNavigate}
              onClick={() => setZoomMode((current) => (current === 'fit-width' ? 'custom' : 'fit-width'))}
            >
              Fit width
            </button>
            <button
              type="button"
              className={`reading-fit-btn${zoomMode === 'fit-page' ? ' reading-fit-btn--active' : ''}`}
              aria-pressed={zoomMode === 'fit-page'}
              disabled={!canNavigate}
              onClick={() => {
                setZoomMode('fit-page')
                setNavigationRequestId((id) => id + 1)
              }}
            >
              Fit page
            </button>
          </div>

          <button
            type="button"
            className="reading-panel-toggle"
            aria-expanded={panelOpen}
            aria-controls={panelId}
            aria-label={panelOpen ? 'Hide reading tools' : 'Show reading tools'}
            onClick={() => setPanelOpen((open) => !open)}
          >
            <PanelRightIcon />
            <span>{panelOpen ? 'Hide tools' : 'Tools'}</span>
          </button>
        </div>
      </header>

      {failure !== null && (
        <div className="reading-alert" role="alert">
          <p className="reading-alert__message">{failure.message}</p>
          {failure.detail !== '' && <p className="reading-alert__detail">{failure.detail}</p>}
        </div>
      )}

      <div className={`reading-body${panelOpen ? '' : ' reading-body--panel-collapsed'}`}>
        <section
          ref={stageRef}
          className={`reading-stage${zoomMode !== 'custom' ? ' reading-stage--fit' : ''}${
            zoomMode === 'fit-page' ? ' reading-stage--fit-page' : ''
          }${readingMode === 'two-page' ? ' reading-stage--two-page' : ''}`}
          aria-label="Document view"
        >
          {hasRenderableDocument ? (
            <PdfViewer
              key={opened.id}
              file={opened.file}
              pageNumber={pageNumber}
              scale={effectiveScale}
              label={`PDF document ${opened.file.name}`}
              mode={readingMode}
              continuous={readingMode === 'single'}
              pageCount={pageCount ?? 0}
              pageMetrics={pageMetrics}
              fitPageRowHeight={zoomMode === 'fit-page' ? (stageSize?.height ?? null) : null}
              continuousGap={continuousGap}
              scrollContainerRef={stageRef}
              navigationRequestId={navigationRequestId}
              onLoad={(summary) => handleDocumentLoad(opened.id, opened.file, summary.pageCount)}
              onLoadFailure={(loadFailure) => updateOpened(opened.id, { failure: loadFailure })}
              onNavigate={(target) => goToPage(target, true)}
              onPageMetrics={(metrics) =>
                setPageMetrics((current) => (sameDimensions(current, metrics) ? current : metrics))
              }
              onVisiblePageChange={(visiblePage) => {
                setPageNumber(visiblePage)
                setPageDraft(String(visiblePage))
                setPageInputError(null)
                recordPosition(opened.file, visiblePage)
              }}
            />
          ) : (
            <div className="reading-empty">
              <h2 className="reading-empty__title">No document open</h2>
              <p className="reading-empty__text">
                Select a document from My library to read it here.
              </p>
              <button
                type="button"
                className="reading-empty__btn"
                onClick={() => fileInputRef.current?.click()}
              >
                Open PDF
              </button>
            </div>
          )}
        </section>

        <nav className="reading-pager" aria-label="Page navigation">
          <button
            type="button"
            className="reading-icon-btn"
            aria-label={readingMode === 'two-page' ? 'Previous spread' : 'Previous page'}
            title={readingMode === 'two-page' ? 'Previous spread' : 'Previous page'}
            disabled={!canStepPrev}
            onClick={() =>
              goToPage(stepPage(pageNumber, pageCount ?? 1, -1, readingMode))
            }
          >
            <ChevronLeftIcon />
          </button>

          <form className="reading-pager__form" onSubmit={submitPage} noValidate>
            <label className="reading-pager__label" htmlFor={pageInputId}>
              {readingMode === 'two-page' ? 'Pages' : 'Page'}
            </label>
            <input
              id={pageInputId}
              className={`reading-pager__input${
                readingMode === 'two-page' ? ' reading-pager__input--spread' : ''
              }`}
              type="text"
              inputMode="numeric"
              value={pageDraft}
              disabled={!canNavigate}
              aria-invalid={pageInputError !== null}
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) => {
                setPageDraft(event.target.value)
                setPageInputError(null)
              }}
            />
            <span className="reading-pager__total">
              {pageCount !== null ? `of ${pageCount}` : 'of —'}
            </span>
          </form>

          <button
            type="button"
            className="reading-icon-btn"
            aria-label={readingMode === 'two-page' ? 'Next spread' : 'Next page'}
            title={readingMode === 'two-page' ? 'Next spread' : 'Next page'}
            disabled={!canStepNext}
            onClick={() =>
              goToPage(stepPage(pageNumber, pageCount ?? 1, 1, readingMode))
            }
          >
            <ChevronRightIcon />
          </button>

          {pageInputError !== null && (
            <span className="reading-pager__error" role="alert">
              {pageInputError}
            </span>
          )}
        </nav>

        {panelOpen && (
          <aside ref={panelRef} id={panelId} className="reading-panel" aria-label="Document navigation">
            <div ref={panelSectionsRef} className="reading-panel__sections">
              <section className="reading-nav-section">
                <button
                  type="button"
                  className="reading-nav-section__toggle"
                  aria-expanded={expandedSections.position}
                  onClick={() => toggleSection('position')}
                >
                  <span className="reading-nav-section__icon">
                    <PositionIcon />
                  </span>
                  <span className="reading-nav-section__label">Last reading position</span>
                  <span className="reading-nav-section__chevron">
                    {expandedSections.position ? <ChevronDownIcon /> : <ChevronRightIcon />}
                  </span>
                </button>

                {expandedSections.position && (
                  <div className="reading-nav-section__body">
                    {hasRenderableDocument ? (
                      <>
                        <button
                          type="button"
                          className="reading-position-btn"
                          disabled={!canNavigate || lastReadingPosition === pageNumber}
                          onClick={() => goToPage(lastReadingPosition, true)}
                        >
                          Page {lastReadingPosition}
                        </button>
                        {previousPosition !== null && (
                          <button
                            type="button"
                            className="reading-position-return"
                            onClick={() => {
                              const target = previousPosition
                              setPreviousPosition(null)
                              goToPage(target, false)
                            }}
                          >
                            Return to page {previousPosition}
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="reading-nav-section__unavailable">No document open</p>
                    )}
                  </div>
                )}
              </section>

              {FUTURE_SECTIONS.map(({ id, label, icon }) => {
                const expanded = expandedSections[id]
                return (
                  <section key={id} className="reading-nav-section">
                    <button
                      type="button"
                      className="reading-nav-section__toggle"
                      aria-expanded={expanded}
                      onClick={() => toggleSection(id)}
                    >
                      <span className="reading-nav-section__icon">{icon()}</span>
                      <span className="reading-nav-section__label">{label}</span>
                      <span className="reading-nav-section__chevron">
                        {expanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
                      </span>
                    </button>

                    {expanded && (
                      <div className="reading-nav-section__body">
                        <p className="reading-nav-section__unavailable">Unavailable</p>
                      </div>
                    )}
                  </section>
                )
              })}
            </div>

            {illustrationSpace >= MIN_ILLUSTRATION_SPACE_PX && (
              <div className="reading-panel__illustration-slot" aria-hidden="true">
                <img
                  className="reading-panel__illustration"
                  src={readingRetrieverUrl}
                  alt=""
                  width={787}
                  height={719}
                  decoding="async"
                  style={{ maxHeight: `${Math.min(220, illustrationSpace)}px` }}
                />
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}
