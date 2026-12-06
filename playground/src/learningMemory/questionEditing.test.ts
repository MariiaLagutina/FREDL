import { describe, expect, it } from 'vitest'
import {
  addQuestionContext,
  createQuestion,
  getCurrentVersion,
  getDisplayText,
  getOriginalVersion,
} from '../domain/learning-memory/question.ts'
import { serializeQuestions } from '../domain/learning-memory/storage-format.ts'
import { createLocalQuestionStore, QUESTION_STORAGE_KEY } from '../persistence/localQuestionStore.ts'
import { MemoryStorage, testEnvironment } from '../testSupport/memoryStorage.ts'
import { captureQuestion, loadCollection } from './questionCapture.ts'
import { editQuestion, questionToDraft } from './questionEditing.ts'

function setup() {
  const storage = new MemoryStorage()
  const store = createLocalQuestionStore(() => storage)
  const env = testEnvironment()
  const saved = ['First?', 'Second?', 'Third?'].map((questionText, index) => {
    const result = captureQuestion(
      store,
      { questionText, originalLanguage: 'en', whyNow: index === 1 ? 'Came up in chapter 3' : '' },
      env,
    )
    if (result.status !== 'saved') {
      throw new Error('setup failed')
    }
    return result.question
  })
  const [first, second, third] = saved as [(typeof saved)[0], (typeof saved)[0], (typeof saved)[0]]
  storage.reads = 0
  storage.writes = 0
  return { storage, store, env, first, second, third }
}

describe('questionToDraft', () => {
  it('starts from the current wording, its language and the latest reason, without touching storage', () => {
    const { storage, second } = setup()
    expect(questionToDraft(second)).toEqual({
      questionText: 'Second?',
      originalLanguage: 'en',
      whyNow: 'Came up in chapter 3',
    })
    expect(storage.reads + storage.writes).toBe(0)
  })
})

describe('editQuestion', () => {
  it('appends a new version and keeps the original wording', () => {
    const { store, env, second } = setup()
    const result = editQuestion(store, second.id, { ...questionToDraft(second), questionText: 'Second, reworded?' }, env)
    expect(result.status).toBe('saved')
    const edited = result.status === 'saved' ? result.question : second
    expect(edited.versions.map((version) => version.text.originalText)).toEqual(['Second?', 'Second, reworded?'])
    expect(getOriginalVersion(edited)).toEqual(getOriginalVersion(second))
    expect(getDisplayText(edited)).toBe('Second, reworded?')
    expect(edited.contexts).toEqual(second.contexts)
  })

  it('builds a full revision history over several edits', () => {
    const { store, env, first } = setup()
    for (const questionText of ['First v2?', 'First v3?']) {
      expect(editQuestion(store, first.id, { questionText, originalLanguage: 'en', whyNow: '' }, env).status).toBe('saved')
    }
    const state = loadCollection(store)
    const stored = state.status === 'ready' ? state.questions.find((q) => q.id === first.id) : undefined
    expect(stored?.versions.map((version) => version.text.originalText)).toEqual(['First?', 'First v2?', 'First v3?'])
    expect(new Set(stored?.versions.map((version) => version.id)).size).toBe(3)
  })

  it('writes nothing and adds no version when nothing has changed', () => {
    const { storage, store, env, second } = setup()
    const before = storage.items.get(QUESTION_STORAGE_KEY)
    expect(editQuestion(store, second.id, questionToDraft(second), env)).toEqual({ status: 'unchanged' })
    expect(storage.writes).toBe(0)
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(before)
  })

  it('treats whitespace changes as a change of wording', () => {
    const { store, env, first } = setup()
    const result = editQuestion(store, first.id, { questionText: 'First? ', originalLanguage: 'en', whyNow: '' }, env)
    expect(result.status === 'saved' && getCurrentVersion(result.question).text.originalText).toBe('First? ')
  })

  it('records a language change as a new version', () => {
    const { store, env, first } = setup()
    const result = editQuestion(store, first.id, { questionText: 'First?', originalLanguage: 'de', whyNow: '' }, env)
    expect(result.status === 'saved' && result.question.versions.map((v) => v.text.originalLanguage)).toEqual(['en', 'de'])
  })

  it('appends a changed reason as a new context record and keeps earlier ones', () => {
    const { store, env, second } = setup()
    const result = editQuestion(store, second.id, { ...questionToDraft(second), whyNow: 'Now relevant for my thesis' }, env)
    expect(result.status === 'saved' && result.question.contexts.map((c) => c.reason)).toEqual([
      'Came up in chapter 3',
      'Now relevant for my thesis',
    ])
    expect(result.status === 'saved' && result.question.versions).toHaveLength(1)
  })

  it('never removes a context record when the reason is cleared', () => {
    const { store, env, second } = setup()
    expect(editQuestion(store, second.id, { ...questionToDraft(second), whyNow: '' }, env)).toEqual({ status: 'unchanged' })
  })

  it('preserves every unrelated question and the order, and persists after reload', () => {
    const { storage, store, env, first, second, third } = setup()
    editQuestion(store, second.id, { ...questionToDraft(second), questionText: 'Changed?' }, env)
    const reloaded = loadCollection(createLocalQuestionStore(() => storage))
    expect(reloaded.status === 'ready' && reloaded.questions.map((q) => q.id)).toEqual([first.id, second.id, third.id])
    expect(reloaded.status === 'ready' && reloaded.questions[0]).toEqual(first)
    expect(reloaded.status === 'ready' && reloaded.questions[2]).toEqual(third)
    expect(reloaded.status === 'ready' && getDisplayText(reloaded.questions[1]!)).toBe('Changed?')
  })

  it('rejects a blank question without reading or writing', () => {
    const { storage, store, env, first } = setup()
    expect(editQuestion(store, first.id, { questionText: '  ', originalLanguage: 'en', whyNow: '' }, env).status).toBe('invalid')
    expect(storage.reads + storage.writes).toBe(0)
  })

  it('keeps the stored records when the write fails', () => {
    const { storage, store, env, first } = setup()
    const before = storage.items.get(QUESTION_STORAGE_KEY)
    storage.failWrites = true
    const result = editQuestion(store, first.id, { questionText: 'New?', originalLanguage: 'en', whyNow: '' }, env)
    expect(result.status).toBe('failed')
    expect(result.status === 'failed' && result.message).toContain('Your text is still in the form')
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(before)
  })

  it('never writes over corrupted or newer stored data', () => {
    for (const value of ['{not json', '{"schemaVersion":2,"questions":[]}']) {
      const { storage, store, env, first } = setup()
      storage.items.set(QUESTION_STORAGE_KEY, value)
      const result = editQuestion(store, first.id, { questionText: 'New?', originalLanguage: 'en', whyNow: '' }, env)
      expect(result.status).toBe('failed')
      expect(storage.writes).toBe(0)
      expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(value)
    }
  })

  it('reports a question that is no longer stored without writing', () => {
    const { storage, store, env } = setup()
    const result = editQuestion(store, 'gone', { questionText: 'New?', originalLanguage: 'en', whyNow: '' }, env)
    expect(result.status).toBe('not-found')
    expect(storage.writes).toBe(0)
  })
})

describe('editQuestion with corrected text and an English translation', () => {
  const derived = {
    originalText: 'Почему эмбединги дрейфуют?',
    originalLanguage: 'ru',
    correctedText: 'Почему эмбеддинги дрейфуют?',
    englishTranslation: 'Why do embeddings drift?',
  }

  function setupDerived() {
    const storage = new MemoryStorage()
    const store = createLocalQuestionStore(() => storage)
    const question = addQuestionContext(
      createQuestion({ id: 'q-1', versionId: 'v-1', text: derived, createdAt: '2026-12-01T09:00:00.000Z' }),
      { id: 'c-1', reason: 'Came up in chapter 3', createdAt: '2026-12-01T09:00:00.000Z' },
    )
    storage.items.set(QUESTION_STORAGE_KEY, serializeQuestions([question]))
    storage.writes = 0
    return { storage, store, question, env: testEnvironment() }
  }

  it('treats an unchanged draft as unchanged and writes nothing', () => {
    const { storage, store, question, env } = setupDerived()
    const before = storage.items.get(QUESTION_STORAGE_KEY)
    expect(editQuestion(store, question.id, questionToDraft(question), env)).toEqual({ status: 'unchanged' })
    expect(storage.writes).toBe(0)
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(before)
  })

  it('keeps the current version with its derived text on a context-only update', () => {
    const { store, question, env } = setupDerived()
    const result = editQuestion(store, question.id, { ...questionToDraft(question), whyNow: 'Asked again in a review' }, env)
    expect(result.status).toBe('saved')
    const saved = result.status === 'saved' ? result.question : question
    expect(saved.versions).toEqual(question.versions)
    expect(getCurrentVersion(saved).text).toEqual(derived)
    expect(saved.contexts.map((context) => context.reason)).toEqual(['Came up in chapter 3', 'Asked again in a review'])
  })

  it('starts a new version without stale derived text when the wording or language changes', () => {
    for (const change of [{ questionText: 'Почему эмбеддинги со временем дрейфуют?' }, { originalLanguage: 'uk' }]) {
      const { storage, store, question, env } = setupDerived()
      const result = editQuestion(store, question.id, { ...questionToDraft(question), ...change }, env)
      expect(result.status).toBe('saved')
      const state = loadCollection(createLocalQuestionStore(() => storage))
      const stored = state.status === 'ready' ? state.questions[0]! : question
      expect(stored.versions).toHaveLength(2)
      expect(stored.versions[0]).toEqual(question.versions[0])
      const current = getCurrentVersion(stored).text
      expect('correctedText' in current).toBe(false)
      expect('englishTranslation' in current).toBe(false)
    }
  })
})
