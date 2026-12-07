import { describe, expect, it } from 'vitest'
import { createLocalQuestionStore, QUESTION_STORAGE_KEY } from '../persistence/localQuestionStore.ts'
import { createLocalThoughtStore, THOUGHT_STORAGE_KEY } from '../persistence/localThoughtStore.ts'
import { MemoryStorage, testEnvironment } from '../testSupport/memoryStorage.ts'
import { captureQuestion } from './questionCapture.ts'
import { cancelDeletion, confirmDeletion, IDLE_DELETION, requestDeletion } from './recordDeletion.ts'
import { captureThought } from './thoughtCapture.ts'

function setup() {
  const storage = new MemoryStorage()
  const stores = { questions: createLocalQuestionStore(() => storage), thoughts: createLocalThoughtStore(() => storage) }
  const question = captureQuestion(stores.questions, { questionText: 'Q?', originalLanguage: 'en', whyNow: '' }, testEnvironment('q'))
  const thought = captureThought(stores.thoughts, { text: 'T', originalLanguage: 'en' }, testEnvironment('t'))
  if (question.status !== 'saved' || thought.status !== 'saved') {
    throw new Error('setup failed')
  }
  storage.reads = 0
  storage.writes = 0
  return { storage, stores, questionId: question.question.id, thoughtId: thought.thought.id }
}

describe('deletion confirmation', () => {
  it('cancelling reads and writes nothing', () => {
    const { storage, questionId, thoughtId } = setup()
    const before = new Map(storage.items)
    for (const state of [requestDeletion('question', questionId), requestDeletion('thought', thoughtId)]) {
      expect(state.status).toBe('confirming')
      expect(cancelDeletion()).toBe(IDLE_DELETION)
    }
    expect(storage.reads + storage.writes).toBe(0)
    expect(storage.items).toEqual(before)
  })

  it('confirming a question deletion leaves thoughts untouched', () => {
    const { storage, stores, questionId } = setup()
    const thoughts = storage.items.get(THOUGHT_STORAGE_KEY)
    const outcome = confirmDeletion(requestDeletion('question', questionId), stores)
    expect(outcome).toEqual({ state: IDLE_DELETION, questions: [] })
    expect(storage.items.get(THOUGHT_STORAGE_KEY)).toBe(thoughts)
  })

  it('confirming a thought deletion leaves questions untouched', () => {
    const { storage, stores, thoughtId } = setup()
    const questions = storage.items.get(QUESTION_STORAGE_KEY)
    const outcome = confirmDeletion(requestDeletion('thought', thoughtId), stores)
    expect(outcome).toEqual({ state: IDLE_DELETION, thoughts: [] })
    expect(storage.items.get(QUESTION_STORAGE_KEY)).toBe(questions)
  })

  it('a failed deletion keeps the dialog open with the error and the record stored', () => {
    const { storage, stores, thoughtId } = setup()
    const before = storage.items.get(THOUGHT_STORAGE_KEY)
    storage.failWrites = true
    const outcome = confirmDeletion(requestDeletion('thought', thoughtId), stores)
    expect(outcome.thoughts).toBeUndefined()
    expect(outcome.state).toMatchObject({ status: 'confirming', kind: 'thought', recordId: thoughtId })
    expect(outcome.state.status === 'confirming' && outcome.state.error).toContain('kept')
    expect(storage.items.get(THOUGHT_STORAGE_KEY)).toBe(before)
  })

  it('confirming without a request does nothing', () => {
    const { storage, stores } = setup()
    expect(confirmDeletion(IDLE_DELETION, stores)).toEqual({ state: IDLE_DELETION })
    expect(storage.reads + storage.writes).toBe(0)
  })
})
