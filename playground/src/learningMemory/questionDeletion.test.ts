import { describe, expect, it } from 'vitest'
import { getDisplayText, reviseQuestion, type Question } from '../domain/learning-memory/question.ts'
import { serializeQuestions } from '../domain/learning-memory/storage-format.ts'
import {
  createLocalQuestionStore,
  QUESTION_STORAGE_KEY,
  type KeyValueStorage,
} from '../persistence/localQuestionStore.ts'
import { captureQuestion, loadCollection, type CaptureEnvironment } from './questionCapture.ts'
import { deleteQuestion } from './questionDeletion.ts'

class MemoryStorage implements KeyValueStorage {
  readonly items = new Map<string, string>()
  failReads = false
  failWrites = false
  reads = 0
  writes = 0

  getItem(key: string): string | null {
    if (this.failReads) {
      throw new Error('read blocked')
    }
    this.reads += 1
    return this.items.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    if (this.failWrites) {
      throw new Error('QuotaExceededError')
    }
    this.writes += 1
    this.items.set(key, value)
  }
}

function environment(): CaptureEnvironment {
  let counter = 0
  return {
    newId: () => `id-${++counter}`,
    now: () => '2026-12-06T10:00:00.000Z',
  }
}

/** Three stored questions; the second has a context and a revision. */
function setup() {
  const storage = new MemoryStorage()
  const store = createLocalQuestionStore(() => storage)
  const env = environment()
  const saved: Question[] = []
  for (const [questionText, whyNow] of [
    ['First question?', ''],
    ['Second question?', 'Came up while reading chapter 3'],
    ['Third question?', ''],
  ] as const) {
    const result = captureQuestion(store, { questionText, originalLanguage: 'en', whyNow }, env)
    if (result.status !== 'saved') {
      throw new Error('setup failed')
    }
    saved.push(result.question)
  }
  const [first, second, third] = saved as [Question, Question, Question]
  const revised = reviseQuestion(second, {
    versionId: 'second-v2',
    text: { originalText: 'Second question, revised?', originalLanguage: 'en' },
    createdAt: '2026-12-06T11:00:00.000Z',
  })
  storage.items.set(QUESTION_STORAGE_KEY, serializeQuestions([first, revised, third]))
  storage.reads = 0
  storage.writes = 0
  return { storage, store, first, second: revised, third }
}

describe('deleteQuestion', () => {
  it('removes only the question with the given ID and persists the result', () => {
    const { storage, store, first, second, third } = setup()
    const result = deleteQuestion(store, second.id)
    expect(result).toEqual({ status: 'deleted', questions: [first, third] })
    expect(storage.writes).toBe(1)
  })

  it('removes the question together with its versions and context records', () => {
    const { storage, store, second } = setup()
    expect(second.versions).toHaveLength(2)
    expect(second.contexts).toHaveLength(1)
    deleteQuestion(store, second.id)
    const stored = storage.items.get(QUESTION_STORAGE_KEY) ?? ''
    for (const id of [second.id, ...second.versions.map((v) => v.id), ...second.contexts.map((c) => c.id)]) {
      expect(stored).not.toContain(`"${id}"`)
    }
    expect(stored).not.toContain('Came up while reading chapter 3')
  })

  it('preserves every unrelated question exactly', () => {
    const { store, first, second, third } = setup()
    deleteQuestion(store, first.id)
    const state = loadCollection(store)
    expect(state).toEqual({ status: 'ready', questions: [second, third] })
  })

  it('remains deleted after a reload from storage', () => {
    const { storage, store, third } = setup()
    deleteQuestion(store, third.id)
    // A new store over the same storage simulates a page reload.
    const reloaded = createLocalQuestionStore(() => storage)
    const state = loadCollection(reloaded)
    expect(state.status === 'ready' && state.questions.map((q) => q.id)).not.toContain(third.id)
    expect(state.status === 'ready' && state.questions).toHaveLength(2)
  })

  it('keeps questions saved elsewhere since the page was loaded', () => {
    const { store, first } = setup()
    let otherIds = 0
    const other = captureQuestion(
      store,
      { questionText: 'Saved in another tab?', originalLanguage: 'en', whyNow: '' },
      { newId: () => `other-${++otherIds}`, now: () => '2026-12-06T12:00:00.000Z' },
    )
    expect(other.status).toBe('saved')
    const result = deleteQuestion(store, first.id)
    expect(result.status === 'deleted' && result.questions.map((q) => getDisplayText(q))).toContain(
      'Saved in another tab?',
    )
  })

  it('reports a question that is no longer stored without writing', () => {
    const { storage, store, first, second, third } = setup()
    const result = deleteQuestion(store, 'missing-id')
    expect(result).toEqual({ status: 'not-found', questions: [first, second, third] })
    expect(storage.writes).toBe(0)
  })

  it('keeps the question when the write fails', () => {
    const { storage, store, second } = setup()
    const before = storage.items.get(QUESTION_STORAGE_KEY)
    storage.failWrites = true
    const result = deleteQuestion(store, second.id)
    expect(result.status).toBe('failed')
    expect(result.status === 'failed' && result.message).toContain('It has been kept')
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(before)
  })

  it('keeps the question when storage cannot be read', () => {
    const { storage, store, second } = setup()
    const before = storage.items.get(QUESTION_STORAGE_KEY)
    storage.failReads = true
    const result = deleteQuestion(store, second.id)
    expect(result.status).toBe('failed')
    expect(result.status === 'failed' && result.message).toContain('not deleted')
    expect(storage.writes).toBe(0)
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(before)
  })

  it('never writes over corrupted storage', () => {
    const { storage, store, second } = setup()
    storage.items.set(QUESTION_STORAGE_KEY, '{not json')
    const result = deleteQuestion(store, second.id)
    expect(result.status).toBe('failed')
    expect(result.status === 'failed' && result.message).toContain('damaged')
    expect(storage.writes).toBe(0)
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe('{not json')
  })

  it('never writes over an unsupported schema version', () => {
    const { storage, store, second } = setup()
    const newer = '{"schemaVersion":2,"questions":[]}'
    storage.items.set(QUESTION_STORAGE_KEY, newer)
    const result = deleteQuestion(store, second.id)
    expect(result.status === 'failed' && result.message).toContain('version 2')
    expect(storage.writes).toBe(0)
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(newer)
  })

  it('deleting the last question stores an empty collection, not missing data', () => {
    const { storage, store, first, second, third } = setup()
    for (const question of [first, second, third]) {
      expect(deleteQuestion(store, question.id).status).toBe('deleted')
    }
    expect(store.load()).toEqual({ status: 'loaded', questions: [] })
    expect(storage.items.has(QUESTION_STORAGE_KEY)).toBe(true)
  })
})
