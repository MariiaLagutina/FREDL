import { describe, expect, it } from 'vitest'
import { createThought } from '../domain/learning-memory/thought.ts'
import { MemoryStorage } from '../testSupport/memoryStorage.ts'
import { QUESTION_STORAGE_KEY } from './localQuestionStore.ts'
import { createLocalThoughtStore, THOUGHT_STORAGE_KEY } from './localThoughtStore.ts'

const thought = createThought({
  id: 't1',
  versionId: 'v1',
  text: { originalText: 'A thought', originalLanguage: 'en' },
  createdAt: '2026-12-06T10:00:00.000Z',
})

describe('local thought store', () => {
  it('uses its own key, separate from questions', () => {
    expect(THOUGHT_STORAGE_KEY).toBe('fredl.learning-memory.thoughts')
    expect(THOUGHT_STORAGE_KEY).not.toBe(QUESTION_STORAGE_KEY)
  })

  it('reports missing storage without writing', () => {
    const storage = new MemoryStorage()
    expect(createLocalThoughtStore(() => storage).load()).toEqual({ status: 'missing' })
    expect(storage.writes).toBe(0)
  })

  it('saves and reloads thoughts, leaving question data untouched', () => {
    const storage = new MemoryStorage()
    storage.items.set(QUESTION_STORAGE_KEY, '{not json')
    const store = createLocalThoughtStore(() => storage)
    expect(store.save([thought])).toEqual({ status: 'saved' })
    expect(createLocalThoughtStore(() => storage).load()).toEqual({ status: 'loaded', thoughts: [thought] })
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe('{not json')
  })

  it('never writes over corrupted or newer thought data', () => {
    for (const value of ['{not json', '{"schemaVersion":2,"thoughts":[]}']) {
      const storage = new MemoryStorage()
      storage.items.set(THOUGHT_STORAGE_KEY, value)
      const result = createLocalThoughtStore(() => storage).save([thought])
      expect(result.status).toBe('blocked')
      expect(storage.items.get(THOUGHT_STORAGE_KEY)).toBe(value)
    }
  })

  it('reports read and write failures', () => {
    const storage = new MemoryStorage()
    const store = createLocalThoughtStore(() => storage)
    storage.failWrites = true
    expect(store.save([thought])).toMatchObject({ status: 'storage-error', operation: 'write' })
    storage.failReads = true
    expect(store.load()).toMatchObject({ status: 'storage-error', operation: 'read' })
  })

  it('reports an inaccessible storage object', () => {
    const store = createLocalThoughtStore(() => {
      throw new Error('SecurityError')
    })
    expect(store.load()).toMatchObject({ status: 'storage-error' })
  })
})
