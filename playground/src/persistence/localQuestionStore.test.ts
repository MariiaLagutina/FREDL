import { describe, expect, it } from 'vitest'
import { createQuestion, reviseQuestion, type Question } from '../domain/learning-memory/question.ts'
import { serializeQuestions } from '../domain/learning-memory/storage-format.ts'
import {
  createLocalQuestionStore,
  QUESTION_STORAGE_KEY,
  type KeyValueStorage,
} from './localQuestionStore.ts'

const T0 = '2026-12-06T10:00:00.000Z'
const T1 = '2026-12-06T11:00:00.000Z'
const PROTOTYPE_KEY = 'fredl-proto-v1'

interface FakeStorage extends KeyValueStorage {
  readonly data: Map<string, string>
  writes: number
}

function fakeStorage(initial: Record<string, string> = {}): FakeStorage {
  const data = new Map(Object.entries(initial))
  const storage: FakeStorage = {
    data,
    writes: 0,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      storage.writes += 1
      data.set(key, value)
    },
  }
  return storage
}

function sampleQuestions(): readonly Question[] {
  const question = createQuestion({
    id: 'q-1',
    versionId: 'v-1',
    text: { originalText: '  Что такое RRF? ', originalLanguage: 'ru', englishTranslation: 'What is RRF?' },
    createdAt: T0,
  })
  return [
    reviseQuestion(question, {
      versionId: 'v-2',
      text: { originalText: 'Как RRF объединяет BM25 и MiniLM?', originalLanguage: 'ru' },
      createdAt: T1,
    }),
  ]
}

describe('storage key', () => {
  it('uses a dedicated FREDL key distinct from the v0.8 prototype', () => {
    expect(QUESTION_STORAGE_KEY).toBe('fredl.learning-memory.questions')
    expect(QUESTION_STORAGE_KEY).not.toBe(PROTOTYPE_KEY)
  })

  it('leaves prototype data untouched when saving', () => {
    const storage = fakeStorage({ [PROTOTYPE_KEY]: '{"prototype":"v0.8"}' })
    createLocalQuestionStore(() => storage).save(sampleQuestions())

    expect(storage.data.get(PROTOTYPE_KEY)).toBe('{"prototype":"v0.8"}')
  })
})

describe('load', () => {
  it('reports missing storage instead of an empty collection', () => {
    expect(createLocalQuestionStore(() => fakeStorage()).load()).toEqual({ status: 'missing' })
  })

  it('distinguishes a stored empty collection from missing storage', () => {
    const storage = fakeStorage()
    const store = createLocalQuestionStore(() => storage)
    expect(store.save([])).toEqual({ status: 'saved' })
    expect(store.load()).toEqual({ status: 'loaded', questions: [] })
  })

  it('round-trips a populated collection', () => {
    const storage = fakeStorage()
    const store = createLocalQuestionStore(() => storage)
    const questions = sampleQuestions()

    expect(store.save(questions)).toEqual({ status: 'saved' })
    const loaded = store.load()
    expect(loaded).toEqual({ status: 'loaded', questions })
    if (loaded.status === 'loaded') {
      expect(Object.isFrozen(loaded.questions)).toBe(true)
      expect(Object.isFrozen(loaded.questions[0])).toBe(true)
    }
  })

  it('reports malformed JSON as corrupted and does not write', () => {
    const storage = fakeStorage({ [QUESTION_STORAGE_KEY]: '{"schemaVersion":1,' })
    const result = createLocalQuestionStore(() => storage).load()

    expect(result).toMatchObject({ status: 'corrupted', reason: 'malformed-json' })
    expect(storage.writes).toBe(0)
    expect(storage.data.get(QUESTION_STORAGE_KEY)).toBe('{"schemaVersion":1,')
  })

  it('reports an invalid record as corrupted with its location', () => {
    const stored = JSON.stringify({ schemaVersion: 1, questions: [{ id: 'q-1', versions: [], contexts: [] }] })
    const storage = fakeStorage({ [QUESTION_STORAGE_KEY]: stored })

    expect(createLocalQuestionStore(() => storage).load()).toMatchObject({
      status: 'corrupted',
      reason: 'invalid-data',
      path: 'questions[0].versions',
    })
    expect(storage.writes).toBe(0)
  })

  it('reports an unsupported schema version', () => {
    const storage = fakeStorage({ [QUESTION_STORAGE_KEY]: '{"schemaVersion":2,"questions":[]}' })
    expect(createLocalQuestionStore(() => storage).load()).toEqual({
      status: 'unsupported-schema-version',
      schemaVersion: 2,
    })
  })

  it('reports a read failure', () => {
    const failure = new Error('SecurityError')
    const storage: KeyValueStorage = {
      getItem: () => {
        throw failure
      },
      setItem: () => undefined,
    }
    expect(createLocalQuestionStore(() => storage).load()).toEqual({
      status: 'storage-error',
      operation: 'read',
      error: failure,
    })
  })

  it('reports a failure to access the storage object itself', () => {
    const failure = new Error('localStorage is disabled')
    const store = createLocalQuestionStore(() => {
      throw failure
    })
    expect(store.load()).toEqual({ status: 'storage-error', operation: 'read', error: failure })
    expect(store.save([])).toEqual({ status: 'storage-error', operation: 'read', error: failure })
  })
})

describe('save', () => {
  it('replaces a previously saved valid collection', () => {
    const storage = fakeStorage()
    const store = createLocalQuestionStore(() => storage)
    store.save(sampleQuestions())

    expect(store.save([])).toEqual({ status: 'saved' })
    expect(store.load()).toEqual({ status: 'loaded', questions: [] })
  })

  it.each([
    ['malformed JSON', 'not json'],
    ['an invalid record', '{"schemaVersion":1,"questions":[{"id":"q-1"}]}'],
    ['an unsupported schema version', '{"schemaVersion":2,"questions":[{"future":true}]}'],
  ])('refuses to overwrite stored %s and preserves it', (_name, stored) => {
    const storage = fakeStorage({ [QUESTION_STORAGE_KEY]: stored })
    const result = createLocalQuestionStore(() => storage).save([])

    expect(result.status).toBe('blocked')
    expect(storage.writes).toBe(0)
    expect(storage.data.get(QUESTION_STORAGE_KEY)).toBe(stored)
  })

  it('rejects invalid questions without writing', () => {
    const stored = serializeQuestions(sampleQuestions())
    const storage = fakeStorage({ [QUESTION_STORAGE_KEY]: stored })
    const [valid] = sampleQuestions()
    const duplicate = [valid, valid] as unknown as readonly Question[]

    expect(createLocalQuestionStore(() => storage).save(duplicate)).toMatchObject({
      status: 'invalid-questions',
      path: 'questions[1].id',
    })
    expect(storage.writes).toBe(0)
    expect(storage.data.get(QUESTION_STORAGE_KEY)).toBe(stored)
  })

  it('blocks saving over an unsupported schema version with additional root fields', () => {
    const stored = '{"schemaVersion":2,"questions":[],"migratedFrom":1,"settings":{"theme":"dark"}}'
    const storage = fakeStorage({ [QUESTION_STORAGE_KEY]: stored })
    const store = createLocalQuestionStore(() => storage)

    expect(store.load()).toEqual({ status: 'unsupported-schema-version', schemaVersion: 2 })
    expect(store.save(sampleQuestions())).toEqual({
      status: 'blocked',
      existing: { status: 'unsupported-schema-version', schemaVersion: 2 },
    })
    expect(storage.writes).toBe(0)
    expect(storage.data.get(QUESTION_STORAGE_KEY)).toBe(stored)
  })

  it.each([
    ['a null entry', [null]],
    ['a question without versions', [{ id: 'q-1', contexts: [] }]],
    ['versions that are not an array', [{ id: 'q-1', versions: {}, contexts: [] }]],
    ['a version without text', [{ id: 'q-1', versions: [{ id: 'v-1', createdAt: T0 }], contexts: [] }]],
    [
      'a question without contexts',
      [{ id: 'q-1', versions: [{ id: 'v-1', text: { originalText: 'Q', originalLanguage: 'en' }, createdAt: T0 }] }],
    ],
  ])('returns invalid-questions when serialization fails for %s', (_name, malformed) => {
    const stored = serializeQuestions(sampleQuestions())
    const storage = fakeStorage({ [QUESTION_STORAGE_KEY]: stored })
    let result: unknown
    expect(() => {
      result = createLocalQuestionStore(() => storage).save(malformed as unknown as readonly Question[])
    }).not.toThrow()

    expect(result).toMatchObject({ status: 'invalid-questions', path: '' })
    expect(storage.writes).toBe(0)
    expect(storage.data.get(QUESTION_STORAGE_KEY)).toBe(stored)
  })

  it('reports a write failure and keeps the previous stored value', () => {
    const stored = serializeQuestions(sampleQuestions())
    const failure = new Error('QuotaExceededError')
    const storage = fakeStorage({ [QUESTION_STORAGE_KEY]: stored })
    storage.setItem = () => {
      throw failure
    }

    expect(createLocalQuestionStore(() => storage).save([])).toEqual({
      status: 'storage-error',
      operation: 'write',
      error: failure,
    })
    expect(storage.data.get(QUESTION_STORAGE_KEY)).toBe(stored)
  })

  it('reports a read failure without writing', () => {
    const storage = fakeStorage()
    storage.getItem = () => {
      throw new Error('SecurityError')
    }

    expect(createLocalQuestionStore(() => storage).save([])).toMatchObject({
      status: 'storage-error',
      operation: 'read',
    })
    expect(storage.writes).toBe(0)
  })
})
