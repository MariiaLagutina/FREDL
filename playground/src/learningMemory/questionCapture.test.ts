import { describe, expect, it } from 'vitest'
import { getOriginalVersion } from '../domain/learning-memory/question.ts'
import { serializeQuestions } from '../domain/learning-memory/storage-format.ts'
import {
  createLocalQuestionStore,
  QUESTION_STORAGE_KEY,
  type KeyValueStorage,
} from '../persistence/localQuestionStore.ts'
import {
  captureQuestion,
  loadCollection,
  type CaptureEnvironment,
  type QuestionDraft,
} from './questionCapture.ts'

class MemoryStorage implements KeyValueStorage {
  readonly items = new Map<string, string>()
  failReads = false
  failWrites = false
  writes = 0

  getItem(key: string): string | null {
    if (this.failReads) {
      throw new Error('read blocked')
    }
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

function setup() {
  const storage = new MemoryStorage()
  const store = createLocalQuestionStore(() => storage)
  return { storage, store }
}

const draft: QuestionDraft = {
  questionText: '  Why does   recall strengthen memory?\n',
  originalLanguage: 'en',
  whyNow: '',
}

describe('loadCollection', () => {
  it('treats missing storage as an empty collection without writing', () => {
    const { storage, store } = setup()
    expect(loadCollection(store)).toEqual({ status: 'ready', questions: [] })
    expect(storage.writes).toBe(0)
  })

  it('reports corrupted data without changing it', () => {
    const { storage, store } = setup()
    storage.items.set(QUESTION_STORAGE_KEY, '{not json')
    const state = loadCollection(store)
    expect(state.status).toBe('unavailable')
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe('{not json')
  })

  it('reports an unsupported schema version', () => {
    const { storage, store } = setup()
    storage.items.set(QUESTION_STORAGE_KEY, '{"schemaVersion":2,"questions":[]}')
    const state = loadCollection(store)
    expect(state).toMatchObject({ status: 'unavailable' })
    expect(state.status === 'unavailable' && state.message).toContain('version 2')
  })

  it('reports inaccessible storage', () => {
    const { storage, store } = setup()
    storage.failReads = true
    expect(loadCollection(store)).toMatchObject({ status: 'unavailable' })
  })
})

describe('captureQuestion', () => {
  it('saves the original text verbatim with the chosen language', () => {
    const { store } = setup()
    const result = captureQuestion(store, { ...draft, originalLanguage: 'ru' }, environment())
    expect(result.status).toBe('saved')
    const loaded = store.load()
    expect(loaded.status).toBe('loaded')
    if (loaded.status !== 'loaded') return
    const [question] = loaded.questions
    expect(question).toBeDefined()
    if (question === undefined) return
    expect(getOriginalVersion(question).text).toEqual({
      originalText: '  Why does   recall strengthen memory?\n',
      originalLanguage: 'ru',
    })
    expect(getOriginalVersion(question).createdAt).toBe('2026-12-06T10:00:00.000Z')
    expect(question.contexts).toEqual([])
  })

  it('stores a non-blank Why now? verbatim as a context entry', () => {
    const { store } = setup()
    const result = captureQuestion(store, { ...draft, whyNow: ' Reading chapter 3 ' }, environment())
    expect(result.status).toBe('saved')
    if (result.status !== 'saved') return
    expect(result.question.contexts).toEqual([
      { id: 'id-3', reason: ' Reading chapter 3 ', createdAt: '2026-12-06T10:00:00.000Z' },
    ])
  })

  it('omits a whitespace-only Why now?', () => {
    const { store } = setup()
    const result = captureQuestion(store, { ...draft, whyNow: '  \n ' }, environment())
    expect(result.status === 'saved' && result.question.contexts).toEqual([])
  })

  it('rejects blank questions without touching storage', () => {
    const { storage, store } = setup()
    for (const questionText of ['', '   ', '\n\t']) {
      expect(captureQuestion(store, { ...draft, questionText }, environment()).status).toBe('invalid')
    }
    expect(storage.writes).toBe(0)
  })

  it('appends to the stored collection, including questions saved elsewhere', () => {
    const { storage, store } = setup()
    const first = captureQuestion(store, { ...draft, questionText: 'First' }, environment())
    expect(first.status).toBe('saved')
    // Another tab, with its own store over the same storage, adds a question.
    const otherTab = createLocalQuestionStore(() => storage)
    const other = captureQuestion(otherTab, { ...draft, questionText: 'Other tab' }, {
      newId: (() => {
        let n = 0
        return () => `other-${++n}`
      })(),
      now: () => '2026-12-06T10:01:00.000Z',
    })
    expect(other.status).toBe('saved')
    const result = captureQuestion(store, { ...draft, questionText: 'Third' }, {
      newId: (() => {
        let n = 0
        return () => `third-${++n}`
      })(),
      now: () => '2026-12-06T10:02:00.000Z',
    })
    expect(result.status).toBe('saved')
    if (result.status !== 'saved') return
    expect(result.questions.map((q) => getOriginalVersion(q).text.originalText)).toEqual([
      'First',
      'Other tab',
      'Third',
    ])
    const loaded = store.load()
    expect(loaded.status === 'loaded' && loaded.questions).toEqual(result.questions)
  })

  it('reports a write failure and leaves stored data unchanged', () => {
    const { storage, store } = setup()
    captureQuestion(store, { ...draft, questionText: 'Existing' }, environment())
    const before = storage.items.get(QUESTION_STORAGE_KEY)
    storage.failWrites = true
    const result = captureQuestion(store, { ...draft, questionText: 'New' }, environment())
    expect(result.status).toBe('failed')
    expect(result.status === 'failed' && result.message).toContain('still in the form')
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(before)
  })

  it('reports a read failure without writing', () => {
    const { storage, store } = setup()
    storage.failReads = true
    expect(captureQuestion(store, draft, environment()).status).toBe('failed')
    expect(storage.writes).toBe(0)
  })

  it('never overwrites corrupted or unsupported stored data', () => {
    for (const raw of ['{broken', '{"schemaVersion":99,"questions":[]}', serializeQuestions([]).replace('[]', '[1]')]) {
      const { storage, store } = setup()
      storage.items.set(QUESTION_STORAGE_KEY, raw)
      expect(captureQuestion(store, draft, environment()).status).toBe('failed')
      expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(raw)
      expect(storage.writes).toBe(0)
    }
  })

  it('gives every capture fresh identifiers from the environment', () => {
    const { store } = setup()
    const env = environment()
    const a = captureQuestion(store, { ...draft, questionText: 'A' }, env)
    const b = captureQuestion(store, { ...draft, questionText: 'B' }, env)
    expect(a.status === 'saved' && a.question.id).toBe('id-1')
    expect(b.status === 'saved' && b.question.id).toBe('id-3')
  })
})
