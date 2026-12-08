import { describe, expect, it } from 'vitest'
import { fixturesRequested, LIBRARY_FIXTURES, selectFixtures } from './libraryFixtures.ts'

describe('fixture preview', () => {
  it('is shown only when requested', () => {
    expect(fixturesRequested('')).toBe(false)
    expect(fixturesRequested('?library-fixtures')).toBe(true)
  })

  it('shows every fixture, or the requested number of them', () => {
    expect(selectFixtures('?library-fixtures')).toHaveLength(LIBRARY_FIXTURES.length)
    expect(selectFixtures('?library-fixtures=8').map((d) => d.id)).toEqual(
      LIBRARY_FIXTURES.slice(0, 8).map((d) => d.id),
    )
    expect(selectFixtures('?library-fixtures=abc')).toHaveLength(LIBRARY_FIXTURES.length)
  })
})
