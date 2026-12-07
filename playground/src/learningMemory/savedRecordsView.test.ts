import { describe, expect, it } from 'vitest'
import { MemoryStorage } from '../testSupport/memoryStorage.ts'
import {
  loadRememberedLayout,
  rememberTabsLayout,
  resolveLayout,
  SAVED_RECORDS_LAYOUT_KEY,
  tabForKey,
} from './savedRecordsView.ts'

describe('resolveLayout', () => {
  it('stacks both sections while each category has five or fewer records', () => {
    expect(resolveLayout('stacked', 0, 0)).toBe('stacked')
    expect(resolveLayout('stacked', 5, 5)).toBe('stacked')
  })

  it('switches to tabs at six records in either category', () => {
    expect(resolveLayout('stacked', 6, 0)).toBe('tabs')
    expect(resolveLayout('stacked', 0, 6)).toBe('tabs')
  })

  it('stays in tabs once remembered, even after deletions below the threshold', () => {
    expect(resolveLayout('tabs', 6, 0)).toBe('tabs')
    expect(resolveLayout('tabs', 2, 1)).toBe('tabs')
    expect(resolveLayout('tabs', 0, 0)).toBe('tabs')
  })
})

describe('remembered layout', () => {
  it('is stacked by default', () => {
    expect(loadRememberedLayout(() => new MemoryStorage())).toBe('stacked')
  })

  it('keeps tab mode across a reload', () => {
    const storage = new MemoryStorage()
    expect(rememberTabsLayout(() => storage)).toBe(true)
    expect(storage.items.get(SAVED_RECORDS_LAYOUT_KEY)).toBe('tabs')
    expect(loadRememberedLayout(() => storage)).toBe('tabs')
    expect(resolveLayout(loadRememberedLayout(() => storage), 1, 1)).toBe('tabs')
  })

  it('treats an unknown or unreadable value as stacked', () => {
    const storage = new MemoryStorage()
    storage.items.set(SAVED_RECORDS_LAYOUT_KEY, 'grid')
    expect(loadRememberedLayout(() => storage)).toBe('stacked')
    storage.failReads = true
    expect(loadRememberedLayout(() => storage)).toBe('stacked')
    expect(
      loadRememberedLayout(() => {
        throw new Error('SecurityError')
      }),
    ).toBe('stacked')
  })

  it('reports when tab mode cannot be remembered', () => {
    const storage = new MemoryStorage()
    storage.failWrites = true
    expect(rememberTabsLayout(() => storage)).toBe(false)
  })
})

describe('tabForKey', () => {
  it('moves between the two tabs with arrows, Home and End', () => {
    expect(tabForKey('ArrowRight', 'questions')).toBe('thoughts')
    expect(tabForKey('ArrowRight', 'thoughts')).toBe('questions')
    expect(tabForKey('ArrowLeft', 'questions')).toBe('thoughts')
    expect(tabForKey('Home', 'thoughts')).toBe('questions')
    expect(tabForKey('End', 'questions')).toBe('thoughts')
  })

  it('ignores other keys', () => {
    expect(tabForKey('Enter', 'questions')).toBeNull()
    expect(tabForKey('ArrowDown', 'questions')).toBeNull()
  })
})
