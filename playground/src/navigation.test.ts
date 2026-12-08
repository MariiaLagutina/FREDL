import { describe, expect, it } from 'vitest'
import { DEFAULT_SECTION, isImplementedSection, NAVIGATION } from './navigation.ts'

describe('navigation', () => {
  it('defaults to My questions', () => {
    expect(DEFAULT_SECTION).toBe('My questions')
  })

  it('marks only My library, Reading and My questions as implemented sections', () => {
    const implemented = NAVIGATION.filter((item) => isImplementedSection(item))
    expect(implemented).toEqual(['My library', 'Reading', 'My questions'])
  })
})
