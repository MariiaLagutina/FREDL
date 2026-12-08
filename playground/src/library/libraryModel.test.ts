import { describe, expect, it } from 'vitest'
import {
  countByView,
  formatAuthors,
  formatShelfRange,
  matchesQuery,
  pawState,
  selectDocuments,
  shelfCapacity,
  shelfWindow,
  stepShelfOffset,
  type LibraryDocument,
} from './libraryModel.ts'

function makeDocument(overrides: Partial<LibraryDocument> & { id: string }): LibraryDocument {
  return {
    documentKind: 'paper',
    title: `Document ${overrides.id}`,
    authors: ['A. Author'],
    year: 2024,
    venue: null,
    publisher: null,
    originalFilename: `${overrides.id}.pdf`,
    isFavourite: false,
    lastOpenedAt: null,
    ...overrides,
  }
}

const documents = [
  makeDocument({ id: 'b1', documentKind: 'book', isFavourite: true, lastOpenedAt: '2026-12-01T10:00:00Z' }),
  makeDocument({ id: 'p1', title: 'Hybrid Retrieval', venue: 'Proceedings of IR', lastOpenedAt: '2026-12-05T10:00:00Z' }),
  makeDocument({ id: 'o1', documentKind: 'other', authors: ['Lab Group'] }),
  makeDocument({ id: 'p2', isFavourite: true }),
]

describe('pawState', () => {
  it('shows one state with favourite taking precedence over opening history', () => {
    expect(pawState(makeDocument({ id: 'x' }))).toBe('unopened')
    expect(pawState(makeDocument({ id: 'x', lastOpenedAt: '2026-12-01T00:00:00Z' }))).toBe('opened')
    expect(pawState(makeDocument({ id: 'x', isFavourite: true }))).toBe('favourite')
    expect(pawState(makeDocument({ id: 'x', isFavourite: true, lastOpenedAt: '2026-12-01T00:00:00Z' }))).toBe(
      'favourite',
    )
  })

  it('restores the opening-history state when a favourite is removed', () => {
    const favourite = makeDocument({ id: 'x', isFavourite: true, lastOpenedAt: '2026-12-01T00:00:00Z' })
    expect(pawState({ ...favourite, isFavourite: false })).toBe('opened')
  })
})

describe('views and search', () => {
  it('counts every automatic view independently of search', () => {
    expect(countByView(documents)).toEqual({ all: 4, books: 1, papers: 2, other: 1, favourites: 2, recent: 2 })
  })

  it('lists recently opened documents most recent first', () => {
    expect(selectDocuments(documents, 'recent', '').map((d) => d.id)).toEqual(['p1', 'b1'])
  })

  it('searches title, authors, venue and file name case-insensitively', () => {
    expect(matchesQuery(documents[1]!, 'hybrid')).toBe(true)
    expect(matchesQuery(documents[1]!, 'proceedings')).toBe(true)
    expect(matchesQuery(documents[2]!, 'lab group')).toBe(true)
    expect(matchesQuery(documents[2]!, 'o1.PDF')).toBe(true)
    expect(matchesQuery(documents[2]!, 'missing')).toBe(false)
    expect(selectDocuments(documents, 'papers', '  ').map((d) => d.id)).toEqual(['p1', 'p2'])
  })
})

describe('bookshelf sliding window', () => {
  const items = Array.from({ length: 10 }, (_, index) => index + 1)
  const capacity = shelfCapacity({ upper: 5, lower: 3 })

  it('advances one document per step: 1–8, 2–9, 3–10', () => {
    let offset = 0
    expect(shelfWindow(items, offset, capacity)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    offset = stepShelfOffset(offset, 1, items.length, capacity)
    expect(shelfWindow(items, offset, capacity)).toEqual([2, 3, 4, 5, 6, 7, 8, 9])
    offset = stepShelfOffset(offset, 1, items.length, capacity)
    expect(shelfWindow(items, offset, capacity)).toEqual([3, 4, 5, 6, 7, 8, 9, 10])
    expect(formatShelfRange(offset, items.length, capacity)).toBe('3–10 of 10')
  })

  it('stops at both collection boundaries and steps backward', () => {
    expect(stepShelfOffset(2, 1, items.length, capacity)).toBe(2)
    expect(stepShelfOffset(2, -1, items.length, capacity)).toBe(1)
    expect(stepShelfOffset(0, -1, items.length, capacity)).toBe(0)
  })

  it('does not move when the collection fits on the shelf', () => {
    expect(stepShelfOffset(0, 1, 6, capacity)).toBe(0)
    expect(shelfWindow(items.slice(0, 6), 3, capacity)).toEqual([1, 2, 3, 4, 5, 6])
    expect(formatShelfRange(0, 6, capacity)).toBe('1–6 of 6')
    expect(formatShelfRange(0, 0, capacity)).toBe('No documents')
  })
})

describe('formatAuthors', () => {
  it('abbreviates more than two authors', () => {
    expect(formatAuthors([])).toBe('Unknown author')
    expect(formatAuthors(['K. Okafor', 'T. Bergmann'])).toBe('K. Okafor, T. Bergmann')
    expect(formatAuthors(['R. Chen', 'L. Ortiz', 'M. Ito'])).toBe('R. Chen et al.')
  })
})
