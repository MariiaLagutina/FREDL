import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject, type WheelEvent } from 'react'
import libraryRetrieverUrl from '../../../assets/brand/illustrations/library-retriever-desk.webp'
import {
  AddArticleIcon,
  AddBookIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FolderIcon,
  NotesIcon,
  SearchIcon,
  SortIcon,
} from '../icons.tsx'
import { SidebarToggle } from '../SidebarToggle.tsx'
import { DocumentCover } from './DocumentCover.tsx'
import { fixturesRequested, selectFixtures, type FixtureDocument } from './libraryFixtures.ts'
import {
  countByView,
  formatAuthors,
  formatShelfRange,
  LIBRARY_VIEWS,
  maxShelfOffset,
  PAW_STATE_LABEL,
  pawState,
  selectDocuments,
  shelfCapacity,
  shelfLayoutFor,
  shelfWindow,
  stepShelfOffset,
  visibleShelfStart,
  type LibraryView,
  type ShelfLayout,
} from './libraryModel.ts'
import './libraryWorkspace.css'

/**
 * The approved composition with the navigation shown: five books above three
 * at desktop widths, three above two when narrower. Used until the shelf is
 * measured; the measured layout adds slots when the navigation is hidden.
 */
const WIDE_SHELF: ShelfLayout = { upper: 5, lower: 3 }
const NARROW_SHELF: ShelfLayout = { upper: 3, lower: 2 }
const WIDE_SHELF_QUERY = '(min-width: 1280px)'

/** A wheel gesture ends after this much quiet time; each gesture moves one step. */
const WHEEL_GESTURE_IDLE_MS = 220


interface LibraryWorkspaceProps {
  /** Documents to show; defaults to the synthetic preview with `?library-fixtures`, otherwise none. */
  readonly documents?: readonly FixtureDocument[]
  readonly sidebarCollapsed: boolean
  readonly sidebarId: string
  readonly onToggleSidebar: () => void
}

export function LibraryWorkspace({
  documents: providedDocuments,
  sidebarCollapsed,
  sidebarId,
  onToggleSidebar,
}: LibraryWorkspaceProps) {
  const [fixturePreview] = useState(
    () => providedDocuments === undefined && fixturesRequested(window.location.search),
  )
  const documents = providedDocuments ?? (fixturePreview ? selectFixtures(window.location.search) : [])

  const [view, setView] = useState<LibraryView>('all')
  const [query, setQuery] = useState('')
  const [offset, setOffset] = useState(0)
  const collectionRef = useRef<HTMLDivElement>(null)
  const probeRef = useRef<HTMLDivElement>(null)
  const shelfLayout = useShelfLayout(collectionRef, probeRef)

  const counts = countByView(documents)
  const visible = selectDocuments(documents, view, query)
  const capacity = shelfCapacity(shelfLayout)
  // The offset is the first visible document; a change of capacity keeps it.
  const shelfOffset = visibleShelfStart(offset, visible.length, capacity)
  const canGoBack = shelfOffset > 0
  const canGoForward = shelfOffset < maxShelfOffset(visible.length, capacity)

  const step = (direction: 1 | -1) =>
    setOffset((current) => stepShelfOffset(current, direction, visible.length, capacity))

  const changeView = (next: LibraryView) => {
    setView(next)
    setOffset(0)
  }
  const changeQuery = (next: string) => {
    setQuery(next)
    setOffset(0)
  }

  return (
    <div className="library">
      <div className="library__title-row">
        <div className="library__heading-group">
          <SidebarToggle
            className="sidebar-toggle"
            collapsed={sidebarCollapsed}
            sidebarId={sidebarId}
            onToggle={onToggleSidebar}
          />
          <div className="library__title">
            <h1 className="page-heading">My library</h1>
            {fixturePreview && <span className="library__fixture-label">Fixture preview</span>}
          </div>
        </div>
      </div>

      <div className="library__search-row">
        <label className="library-search">
          <SearchIcon />
          <span className="visually-hidden">Search the library</span>
          <input
            type="search"
            className="library-search__input"
            placeholder="Search titles, authors, venues…"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
          />
        </label>
        {visible.length > capacity && (
          <div className="shelf-nav" role="group" aria-label="Browse the bookshelf">
            <span className="shelf-nav__range" aria-live="polite">
              {formatShelfRange(shelfOffset, visible.length, capacity)}
            </span>
            <button
              type="button"
              className="shelf-nav__button"
              aria-label="Previous document"
              disabled={!canGoBack}
              onClick={() => step(-1)}
            >
              <ChevronLeftIcon />
            </button>
            <button
              type="button"
              className="shelf-nav__button"
              aria-label="Next document"
              disabled={!canGoForward}
              onClick={() => step(1)}
            >
              <ChevronRightIcon />
            </button>
          </div>
        )}
      </div>

      <div className="library__views" role="group" aria-label="Automatic views">
        {LIBRARY_VIEWS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="library-view"
            aria-pressed={view === id}
            onClick={() => changeView(id)}
          >
            {label}
            <span className="library-view__count">{counts[id]}</span>
          </button>
        ))}
      </div>


      <LibraryTools />

      {/* Measures the shelf geometry from the stylesheet (see useShelfLayout). */}
      <div ref={probeRef} className="shelf-probe" aria-hidden="true">
        <span className="shelf-probe__cover" />
        <span className="shelf-probe__gap" />
        <span className="shelf-probe__upper" />
        <span className="shelf-probe__lower" />
      </div>

      <div
        ref={collectionRef}
        className={`library__collection${documents.length === 0 ? ' library__collection--empty' : ''}`}
      >
        {documents.length === 0 ? (
          <EmptyLibrary />
        ) : visible.length === 0 ? (
          <p className="library__no-match">No documents match this view and search.</p>
        ) : (
          <Bookshelf
            documents={shelfWindow(visible, shelfOffset, capacity)}
            layout={shelfLayout}
            range={formatShelfRange(shelfOffset, visible.length, capacity)}
            onStep={step}
            onBoundary={(edge) => setOffset(edge === 'start' ? 0 : maxShelfOffset(visible.length, capacity))}
          />
        )}
      </div>

      {/* Warmth 8 of the chosen illustration colour (see .library__fredl): red × 1.0096, blue × 0.9904. */}
      <svg className="library__filter-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="library-illustration-tone" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="1.0096 0 0 0 0  0 1 0 0 0  0 0 0.9904 0 0  0 0 0 1 0" />
        </filter>
      </svg>
      {/* Permanent, decorative Fredl composition; never covered by documents. */}
      <img
        className="library__fredl"
        src={libraryRetrieverUrl}
        alt=""
        aria-hidden="true"
        width={1671}
        height={941}
      />
    </div>
  )
}

/**
 * Slots per row, from the shelf's left edge, the cover width and the right
 * limits the stylesheet keeps clear for Fredl (.shelf-probe). The covers
 * keep the size of the approved composition; when the navigation is hidden
 * the shelf starts further left and gains whole slots.
 */
function useShelfLayout(
  collection: RefObject<HTMLDivElement | null>,
  probe: RefObject<HTMLDivElement | null>,
): ShelfLayout {
  const [layout, setLayout] = useState<ShelfLayout>(() =>
    window.matchMedia(WIDE_SHELF_QUERY).matches ? WIDE_SHELF : NARROW_SHELF,
  )
  useLayoutEffect(() => {
    const collectionElement = collection.current
    const probeElement = probe.current
    if (collectionElement === null || probeElement === null) {
      return
    }
    const width = (part: string) =>
      probeElement.querySelector(`.shelf-probe__${part}`)?.getBoundingClientRect().width ?? 0
    const measure = () => {
      const coverWidth = width('cover')
      if (coverWidth <= 0) {
        return
      }
      const next = shelfLayoutFor({
        left: collectionElement.getBoundingClientRect().left,
        coverWidth,
        gap: width('gap'),
        upperLimit: width('upper'),
        lowerLimit: width('lower'),
      })
      setLayout((current) => (current.upper === next.upper && current.lower === next.lower ? current : next))
    }
    measure()
    window.addEventListener('resize', measure)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(collectionElement)
    return () => {
      window.removeEventListener('resize', measure)
      observer?.disconnect()
    }
  }, [collection, probe])
  return layout
}

const LIBRARY_TOOLS = [
  { label: 'My folders', Icon: FolderIcon },
  { label: 'Sort', Icon: SortIcon },
  { label: 'Notes', Icon: NotesIcon },
  { label: 'Add books', Icon: AddBookIcon },
  { label: 'Add articles', Icon: AddArticleIcon },
] as const

/**
 * Compact square library tools: a 2 × 2 block, with Add articles as a fifth
 * tile below its left column. Their behaviour is planned, not implemented.
 */
function LibraryTools() {
  return (
    <div className="library-tools" role="group" aria-label="Library tools">
      {LIBRARY_TOOLS.map(({ label, Icon }) => (
        <button key={label} type="button" className="library-tool" aria-disabled="true" title={`${label} — planned`}>
          <Icon size={34} />
          <span className="library-tool__label">{label}</span>
        </button>
      ))}
    </div>
  )
}

function EmptyLibrary() {
  return (
    <section className="library-empty" aria-labelledby="library-empty-heading">
      <h2 id="library-empty-heading" className="library-empty__heading">
        Your personal library is ready
      </h2>
      <p className="library-empty__text">
        Import your own technical books with <strong>Add books</strong>, and research papers and other PDFs with{' '}
        <strong>Add articles</strong>, to keep them organised locally on your computer.
      </p>
    </section>
  )
}

interface BookshelfProps {
  readonly documents: readonly FixtureDocument[]
  readonly layout: ShelfLayout
  readonly range: string
  readonly onStep: (direction: 1 | -1) => void
  readonly onBoundary: (edge: 'start' | 'end') => void
}

/**
 * Fixed slots: the upper row, then the lower row. Browsing moves documents
 * through the slots one at a time; the slots themselves never move.
 */
function Bookshelf({ documents, layout, range, onStep, onBoundary }: BookshelfProps) {
  const gestureActive = useRef(false)
  const gestureTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(gestureTimer.current), [])

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX
    if (Math.abs(delta) < 1) {
      return
    }
    window.clearTimeout(gestureTimer.current)
    gestureTimer.current = window.setTimeout(() => {
      gestureActive.current = false
    }, WHEEL_GESTURE_IDLE_MS)
    if (!gestureActive.current) {
      gestureActive.current = true
      onStep(delta > 0 ? 1 : -1)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const actions: Record<string, () => void> = {
      ArrowRight: () => onStep(1),
      ArrowDown: () => onStep(1),
      ArrowLeft: () => onStep(-1),
      ArrowUp: () => onStep(-1),
      Home: () => onBoundary('start'),
      End: () => onBoundary('end'),
    }
    const action = actions[event.key]
    if (action !== undefined) {
      event.preventDefault()
      action()
    }
  }

  const rows = [documents.slice(0, layout.upper), documents.slice(layout.upper)]
  return (
    <div
      className="shelf"
      tabIndex={0}
      role="region"
      aria-label={`Bookshelf, documents ${range}. Use the arrow keys or the mouse wheel to browse.`}
      onWheel={handleWheel}
      onKeyDown={handleKeyDown}
    >
      {rows.map((row, rowIndex) => (
        <ol key={rowIndex} className="shelf__row">
          {row.map((document) => (
            <li key={document.id} className="shelf__slot">
              <article className="shelf-book">
                <DocumentCover document={document} sampleCover={document.sampleCover} />
                <h2 className="shelf-book__title">{document.title}</h2>
                <p className="shelf-book__authors">{formatAuthors(document.authors)}</p>
                <p className="visually-hidden">{PAW_STATE_LABEL[pawState(document)]}</p>
              </article>
            </li>
          ))}
        </ol>
      ))}
    </div>
  )
}
