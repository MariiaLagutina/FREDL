import { useEffect, useRef, useState, type KeyboardEvent, type WheelEvent } from 'react'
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
import { DocumentCover } from './DocumentCover.tsx'
import { fixturesRequested, selectFixtures, type FixtureDocument } from './libraryFixtures.ts'
import {
  clampShelfOffset,
  countByView,
  formatAuthors,
  formatShelfRange,
  LIBRARY_VIEWS,
  maxShelfOffset,
  PAW_STATE_LABEL,
  pawState,
  selectDocuments,
  shelfCapacity,
  shelfWindow,
  stepShelfOffset,
  type LibraryView,
  type ShelfLayout,
} from './libraryModel.ts'
import './libraryWorkspace.css'

/** Five books above three at desktop widths; three above two when narrower. */
const WIDE_SHELF: ShelfLayout = { upper: 5, lower: 3 }
const NARROW_SHELF: ShelfLayout = { upper: 3, lower: 2 }
const WIDE_SHELF_QUERY = '(min-width: 1280px)'

/** A wheel gesture ends after this much quiet time; each gesture moves one step. */
const WHEEL_GESTURE_IDLE_MS = 220


interface LibraryWorkspaceProps {
  /** Documents to show; defaults to the synthetic preview with `?library-fixtures`, otherwise none. */
  readonly documents?: readonly FixtureDocument[]
}

export function LibraryWorkspace({ documents: providedDocuments }: LibraryWorkspaceProps) {
  const [fixturePreview] = useState(
    () => providedDocuments === undefined && fixturesRequested(window.location.search),
  )
  const documents = providedDocuments ?? (fixturePreview ? selectFixtures(window.location.search) : [])

  const [view, setView] = useState<LibraryView>('all')
  const [query, setQuery] = useState('')
  const [offset, setOffset] = useState(0)
  const shelfLayout = useShelfLayout()

  const counts = countByView(documents)
  const visible = selectDocuments(documents, view, query)
  const capacity = shelfCapacity(shelfLayout)
  const shelfOffset = clampShelfOffset(offset, visible.length, capacity)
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
        <div className="library__title">
          <h1 className="page-heading">My library</h1>
          {fixturePreview && <span className="library__fixture-label">Fixture preview</span>}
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

      <div className={`library__collection${documents.length === 0 ? ' library__collection--empty' : ''}`}>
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

function useShelfLayout(): ShelfLayout {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE_SHELF_QUERY).matches)
  useEffect(() => {
    const media = window.matchMedia(WIDE_SHELF_QUERY)
    const update = () => setWide(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return wide ? WIDE_SHELF : NARROW_SHELF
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
