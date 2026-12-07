import { describe, expect, it } from 'vitest'
import { createThought, getCurrentThoughtVersion, getThoughtDisplayText } from '../domain/learning-memory/thought.ts'
import { serializeThoughts } from '../domain/learning-memory/thought-storage-format.ts'
import { createLocalQuestionStore, QUESTION_STORAGE_KEY } from '../persistence/localQuestionStore.ts'
import { createLocalThoughtStore, THOUGHT_STORAGE_KEY } from '../persistence/localThoughtStore.ts'
import { MemoryStorage, testEnvironment } from '../testSupport/memoryStorage.ts'
import { captureQuestion } from './questionCapture.ts'
import {
  captureThought,
  deleteThought,
  editThought,
  loadThoughtCollection,
  thoughtToDraft,
} from './thoughtCapture.ts'

function setup(count = 3) {
  const storage = new MemoryStorage()
  const store = createLocalThoughtStore(() => storage)
  const env = testEnvironment('t')
  const thoughts = Array.from({ length: count }, (_, index) => {
    const result = captureThought(store, { text: `Thought ${index + 1}`, originalLanguage: 'en' }, env)
    if (result.status !== 'saved') {
      throw new Error('setup failed')
    }
    return result.thought
  })
  storage.reads = 0
  storage.writes = 0
  return { storage, store, env, thoughts }
}

describe('captureThought', () => {
  it('stores the text verbatim with its language and no source', () => {
    const storage = new MemoryStorage()
    const store = createLocalThoughtStore(() => storage)
    const result = captureThought(store, { text: '  Мысль\nв две строки ', originalLanguage: 'ru' }, testEnvironment())
    expect(result.status).toBe('saved')
    const state = loadThoughtCollection(createLocalThoughtStore(() => storage))
    expect(state.status === 'ready' && state.thoughts[0]?.versions[0].text).toEqual({
      originalText: '  Мысль\nв две строки ',
      originalLanguage: 'ru',
    })
  })

  it('appends to the stored collection and leaves questions untouched', () => {
    const storage = new MemoryStorage()
    const questions = createLocalQuestionStore(() => storage)
    captureQuestion(questions, { questionText: 'A question?', originalLanguage: 'en', whyNow: '' }, testEnvironment('q'))
    const questionData = storage.items.get(QUESTION_STORAGE_KEY)
    const store = createLocalThoughtStore(() => storage)
    captureThought(store, { text: 'One', originalLanguage: 'en' }, testEnvironment('a'))
    captureThought(store, { text: 'Two', originalLanguage: 'en' }, testEnvironment('b'))
    const state = loadThoughtCollection(store)
    expect(state.status === 'ready' && state.thoughts.map(getThoughtDisplayText)).toEqual(['One', 'Two'])
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(questionData)
  })

  it('rejects a blank thought without reading or writing', () => {
    const { storage, store, env } = setup()
    expect(captureThought(store, { text: ' \n ', originalLanguage: 'en' }, env).status).toBe('invalid')
    expect(storage.reads + storage.writes).toBe(0)
  })

  it('keeps stored data and reports a write failure', () => {
    const { storage, store, env } = setup()
    const before = storage.items.get(THOUGHT_STORAGE_KEY)
    storage.failWrites = true
    const result = captureThought(store, { text: 'New', originalLanguage: 'en' }, env)
    expect(result.status === 'failed' && result.message).toContain('Your text is still in the form')
    expect(storage.items.get(THOUGHT_STORAGE_KEY)).toBe(before)
  })
})

describe('loadThoughtCollection', () => {
  it('treats missing storage as empty and reports unreadable data without changing it', () => {
    const storage = new MemoryStorage()
    const store = createLocalThoughtStore(() => storage)
    expect(loadThoughtCollection(store)).toEqual({ status: 'ready', thoughts: [] })
    storage.items.set(THOUGHT_STORAGE_KEY, '{"schemaVersion":3,"thoughts":[]}')
    const state = loadThoughtCollection(store)
    expect(state.status === 'unavailable' && state.message).toContain('version 3')
    expect(storage.writes).toBe(0)
  })
})

describe('editThought', () => {
  it('appends a version, keeps the original and persists after reload', () => {
    const { storage, store, env, thoughts } = setup()
    const target = thoughts[1]!
    const result = editThought(store, target.id, { ...thoughtToDraft(target), text: 'Thought 2, revised' }, env)
    expect(result.status).toBe('saved')
    const reloaded = loadThoughtCollection(createLocalThoughtStore(() => storage))
    const stored = reloaded.status === 'ready' ? reloaded.thoughts : []
    expect(stored[1]?.versions.map((version) => version.text.originalText)).toEqual(['Thought 2', 'Thought 2, revised'])
    expect(stored[0]).toEqual(thoughts[0])
    expect(stored[2]).toEqual(thoughts[2])
  })

  it('writes nothing when nothing has changed', () => {
    const { storage, store, env, thoughts } = setup()
    expect(editThought(store, thoughts[0]!.id, thoughtToDraft(thoughts[0]!), env)).toEqual({ status: 'unchanged' })
    expect(storage.writes).toBe(0)
  })

  it('keeps stored data when the write fails or the data cannot be read', () => {
    const { storage, store, env, thoughts } = setup()
    const before = storage.items.get(THOUGHT_STORAGE_KEY)
    storage.failWrites = true
    expect(editThought(store, thoughts[0]!.id, { text: 'Changed', originalLanguage: 'en' }, env).status).toBe('failed')
    storage.failWrites = false
    storage.items.set(THOUGHT_STORAGE_KEY, '{not json')
    expect(editThought(store, thoughts[0]!.id, { text: 'Changed', originalLanguage: 'en' }, env).status).toBe('failed')
    expect(storage.items.get(THOUGHT_STORAGE_KEY)).toBe('{not json')
    expect(before).toBeDefined()
  })

  it('reports a thought that is no longer stored', () => {
    const { store, env } = setup()
    expect(editThought(store, 'gone', { text: 'Changed', originalLanguage: 'en' }, env).status).toBe('not-found')
  })
})

describe('deleteThought', () => {
  it('removes only that thought with all its versions and persists after reload', () => {
    const { storage, store, env, thoughts } = setup()
    const target = thoughts[1]!
    editThought(store, target.id, { text: 'Thought 2, revised', originalLanguage: 'en' }, env)
    const result = deleteThought(store, target.id)
    expect(result.status === 'deleted' && result.thoughts).toEqual([thoughts[0], thoughts[2]])
    const raw = storage.items.get(THOUGHT_STORAGE_KEY) ?? ''
    expect(raw).not.toContain(target.id)
    expect(raw).not.toContain('Thought 2')
    const reloaded = loadThoughtCollection(createLocalThoughtStore(() => storage))
    expect(reloaded).toEqual({ status: 'ready', thoughts: [thoughts[0], thoughts[2]] })
  })

  it('keeps the thought when the write fails', () => {
    const { storage, store, thoughts } = setup()
    const before = storage.items.get(THOUGHT_STORAGE_KEY)
    storage.failWrites = true
    const result = deleteThought(store, thoughts[0]!.id)
    expect(result.status === 'failed' && result.message).toContain('It has been kept')
    expect(storage.items.get(THOUGHT_STORAGE_KEY)).toBe(before)
  })

  it('never writes over corrupted or newer data', () => {
    for (const value of ['{not json', '{"schemaVersion":2,"thoughts":[]}']) {
      const { storage, store, thoughts } = setup()
      storage.items.set(THOUGHT_STORAGE_KEY, value)
      expect(deleteThought(store, thoughts[0]!.id).status).toBe('failed')
      expect(storage.items.get(THOUGHT_STORAGE_KEY)).toBe(value)
    }
  })

  it('describes each kind of save failure accurately and keeps the thought', () => {
    const { storage, store, thoughts } = setup()
    const before = storage.items.get(THOUGHT_STORAGE_KEY)
    const failing = (saved: ReturnType<typeof store.save>): typeof store => ({ load: store.load, save: () => saved })
    const read = deleteThought(failing({ status: 'storage-error', operation: 'read', error: new Error('x') }), thoughts[0]!.id)
    expect(read).toEqual({
      status: 'failed',
      message: 'Your thought could not be deleted because browser storage could not be read. It has been kept.',
    })
    const invalid = deleteThought(failing({ status: 'invalid-thoughts', path: 'thoughts[0]', message: 'bad' }), thoughts[0]!.id)
    expect(invalid).toEqual({
      status: 'failed',
      message: 'Your thought could not be deleted because the remaining thoughts did not pass validation (bad). It has been kept.',
    })
    expect(storage.items.get(THOUGHT_STORAGE_KEY)).toBe(before)
  })

  it('reports an already deleted thought without writing', () => {
    const { storage, store } = setup()
    expect(deleteThought(store, 'gone').status).toBe('not-found')
    expect(storage.writes).toBe(0)
  })
})

describe('editThought with corrected text and an English translation', () => {
  const derived = {
    originalText: 'Мысль с опечаткой',
    originalLanguage: 'ru',
    correctedText: 'Мысль без опечатки',
    englishTranslation: 'A thought without a typo',
  }

  function setupDerived() {
    const storage = new MemoryStorage()
    const store = createLocalThoughtStore(() => storage)
    const thought = createThought({ id: 't-1', versionId: 'v-1', text: derived, createdAt: '2026-12-01T09:00:00.000Z' })
    storage.items.set(THOUGHT_STORAGE_KEY, serializeThoughts([thought]))
    storage.writes = 0
    return { storage, store, thought, env: testEnvironment() }
  }

  it('treats an unchanged draft as unchanged and writes nothing', () => {
    const { storage, store, thought, env } = setupDerived()
    const before = storage.items.get(THOUGHT_STORAGE_KEY)
    expect(editThought(store, thought.id, thoughtToDraft(thought), env)).toEqual({ status: 'unchanged' })
    expect(storage.writes).toBe(0)
    expect(storage.items.get(THOUGHT_STORAGE_KEY)).toBe(before)
  })

  it('starts a new version without stale derived text when the wording or language changes', () => {
    for (const change of [{ text: 'Мысль, переписанная заново' }, { originalLanguage: 'uk' }]) {
      const { storage, store, thought, env } = setupDerived()
      const result = editThought(store, thought.id, { ...thoughtToDraft(thought), ...change }, env)
      expect(result.status).toBe('saved')
      const state = loadThoughtCollection(createLocalThoughtStore(() => storage))
      const stored = state.status === 'ready' ? state.thoughts[0]! : thought
      expect(stored.versions).toHaveLength(2)
      expect(stored.versions[0]).toEqual(thought.versions[0])
      const current = getCurrentThoughtVersion(stored).text
      expect('correctedText' in current).toBe(false)
      expect('englishTranslation' in current).toBe(false)
    }
  })
})
