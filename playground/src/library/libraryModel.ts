// My library (ML.2.1): pure view model for the bookshelf.
// Document records mirror the fields of the ML.1 `/library/documents` API that
// the interface needs; ML.2.2 connects them to that API.

export type DocumentKind = 'book' | 'paper' | 'other'

export interface LibraryDocument {
  readonly id: string
  readonly documentKind: DocumentKind
  readonly title: string
  readonly authors: readonly string[]
  readonly year: number | null
  readonly venue: string | null
  readonly publisher: string | null
  readonly originalFilename: string
  readonly isFavourite: boolean
  /** UTC ISO-8601 timestamp; null until the document has been opened in Reading. */
  readonly lastOpenedAt: string | null
}

export const LIBRARY_VIEWS = [
  { id: 'all', label: 'All documents' },
  { id: 'books', label: 'Books' },
  { id: 'papers', label: 'Research papers' },
  { id: 'other', label: 'Other documents' },
  { id: 'favourites', label: 'Favourites' },
  { id: 'recent', label: 'Recently opened' },
] as const

export type LibraryView = (typeof LIBRARY_VIEWS)[number]['id']

export function matchesView(document: LibraryDocument, view: LibraryView): boolean {
  switch (view) {
    case 'all':
      return true
    case 'books':
      return document.documentKind === 'book'
    case 'papers':
      return document.documentKind === 'paper'
    case 'other':
      return document.documentKind === 'other'
    case 'favourites':
      return document.isFavourite
    case 'recent':
      return document.lastOpenedAt !== null
  }
}

/** Case-insensitive match on title, authors, venue, publisher and file name. */
export function matchesQuery(document: LibraryDocument, query: string): boolean {
  const needle = query.trim().toLocaleLowerCase()
  if (needle === '') {
    return true
  }
  const haystack = [
    document.title,
    ...document.authors,
    document.venue ?? '',
    document.publisher ?? '',
    document.originalFilename,
  ]
  return haystack.some((value) => value.toLocaleLowerCase().includes(needle))
}

/**
 * Documents shown for a view and search text. "Recently opened" lists the most
 * recently opened first; every other view keeps the library order.
 */
export function selectDocuments(
  documents: readonly LibraryDocument[],
  view: LibraryView,
  query: string,
): readonly LibraryDocument[] {
  const selected = documents.filter((document) => matchesView(document, view) && matchesQuery(document, query))
  if (view === 'recent') {
    return [...selected].sort((a, b) => (b.lastOpenedAt ?? '').localeCompare(a.lastOpenedAt ?? ''))
  }
  return selected
}

/** Counts per view for the category tabs; independent of the search text. */
export function countByView(documents: readonly LibraryDocument[]): Record<LibraryView, number> {
  const counts = { all: 0, books: 0, papers: 0, other: 0, favourites: 0, recent: 0 }
  for (const document of documents) {
    for (const { id } of LIBRARY_VIEWS) {
      if (matchesView(document, id)) {
        counts[id] += 1
      }
    }
  }
  return counts
}

/**
 * Paw-print cover indicator. Exactly one state is shown: favourite takes
 * precedence over opening history, and removing a favourite restores the
 * opening-history state.
 */
export type PawState = 'unopened' | 'opened' | 'favourite'

export function pawState(document: LibraryDocument): PawState {
  if (document.isFavourite) {
    return 'favourite'
  }
  return document.lastOpenedAt === null ? 'unopened' : 'opened'
}

export const PAW_STATE_LABEL: Record<PawState, string> = {
  unopened: 'Not opened yet',
  opened: 'Opened before',
  favourite: 'Favourite',
}

/**
 * Bookshelf sliding window. The shelf has a fixed number of slots (upper row
 * then lower row); the window starts at `offset` and moves by one document
 * per step, so slot positions never change.
 */
export interface ShelfLayout {
  readonly upper: number
  readonly lower: number
}

export function shelfCapacity(layout: ShelfLayout): number {
  return layout.upper + layout.lower
}

export function maxShelfOffset(total: number, capacity: number): number {
  return Math.max(0, total - capacity)
}

export function clampShelfOffset(offset: number, total: number, capacity: number): number {
  return Math.min(Math.max(0, offset), maxShelfOffset(total, capacity))
}

/**
 * The first visible position. When the shelf gains slots (a wider window or
 * a collapsed navigation), the first visible document is kept even past the
 * last full window, so the end of the shelf may show free slots; stepping
 * back fills them one at a time. When the whole collection fits, it is shown
 * from the start.
 */
export function visibleShelfStart(offset: number, total: number, capacity: number): number {
  if (total <= capacity) {
    return 0
  }
  return Math.min(Math.max(0, offset), total - 1)
}

/**
 * One navigation step from the visible start; `direction` is +1 (forward)
 * or -1 (backward). Forward stops at the last full window.
 */
export function stepShelfOffset(offset: number, direction: 1 | -1, total: number, capacity: number): number {
  const start = visibleShelfStart(offset, total, capacity)
  if (direction === 1) {
    return start < maxShelfOffset(total, capacity) ? start + 1 : start
  }
  return Math.max(0, start - 1)
}

export function shelfWindow<T>(items: readonly T[], offset: number, capacity: number): readonly T[] {
  const start = visibleShelfStart(offset, items.length, capacity)
  return items.slice(start, start + capacity)
}

/** "1–8 of 10", or "No documents". Positions are one-based. */
export function formatShelfRange(offset: number, total: number, capacity: number): string {
  if (total === 0) {
    return 'No documents'
  }
  const start = visibleShelfStart(offset, total, capacity)
  const end = Math.min(total, start + capacity)
  return `${start + 1}–${end} of ${total}`
}

/** Measured shelf geometry, in CSS pixels from the viewport's left edge. */
export interface ShelfGeometry {
  /** Left edge of the first slot. */
  readonly left: number
  readonly coverWidth: number
  readonly gap: number
  /** Right edges the upper and lower rows may reach (kept clear for Fredl). */
  readonly upperLimit: number
  readonly lowerLimit: number
}

/**
 * Slots per row: as many covers of the fixed width as fit between the left
 * edge and each row's limit, never fewer than one. Covers are never made
 * smaller to add slots.
 */
export function shelfLayoutFor(geometry: ShelfGeometry): ShelfLayout {
  const { left, coverWidth, gap, upperLimit, lowerLimit } = geometry
  const slots = (limit: number) => Math.max(1, Math.floor((limit - left + gap + 0.5) / (coverWidth + gap)))
  return { upper: slots(upperLimit), lower: slots(lowerLimit) }
}

export function formatAuthors(authors: readonly string[]): string {
  if (authors.length === 0) {
    return 'Unknown author'
  }
  if (authors.length <= 2) {
    return authors.join(', ')
  }
  return `${authors[0]} et al.`
}
