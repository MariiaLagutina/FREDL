// Confirmation step for permanently deleting a saved question or thought.
//
// A deletion is only requested until the user confirms it; cancelling never
// reads or writes storage. On confirmation the record is removed through its
// own validated workflow (questionDeletion.ts or thoughtCapture.ts). On a
// failure the dialog stays open with the error and the record is kept.

import type { Question } from '../domain/learning-memory/question.ts'
import type { Thought } from '../domain/learning-memory/thought.ts'
import type { QuestionStore } from '../persistence/localQuestionStore.ts'
import type { ThoughtStore } from '../persistence/localThoughtStore.ts'
import { deleteQuestion } from './questionDeletion.ts'
import { deleteThought } from './thoughtCapture.ts'

export type RecordKind = 'question' | 'thought'

export type DeletionState =
  | { readonly status: 'idle' }
  | {
      readonly status: 'confirming'
      readonly kind: RecordKind
      readonly recordId: string
      readonly error: string | null
    }

export const IDLE_DELETION: DeletionState = Object.freeze({ status: 'idle' })

export function requestDeletion(kind: RecordKind, recordId: string): DeletionState {
  return { status: 'confirming', kind, recordId, error: null }
}

export function cancelDeletion(): DeletionState {
  return IDLE_DELETION
}

export interface DeletionStores {
  readonly questions: QuestionStore
  readonly thoughts: ThoughtStore
}

export interface ConfirmDeletionOutcome {
  readonly state: DeletionState
  /** The stored question collection to display; present only after a question deletion. */
  readonly questions?: readonly Question[]
  /** The stored thought collection to display; present only after a thought deletion. */
  readonly thoughts?: readonly Thought[]
}

/** Deletes the requested record. On failure the dialog stays open with the error. */
export function confirmDeletion(state: DeletionState, stores: DeletionStores): ConfirmDeletionOutcome {
  if (state.status !== 'confirming') {
    return { state }
  }
  if (state.kind === 'question') {
    const result = deleteQuestion(stores.questions, state.recordId)
    return result.status === 'failed'
      ? { state: { ...state, error: result.message } }
      : { state: IDLE_DELETION, questions: result.questions }
  }
  const result = deleteThought(stores.thoughts, state.recordId)
  return result.status === 'failed'
    ? { state: { ...state, error: result.message } }
    : { state: IDLE_DELETION, thoughts: result.thoughts }
}
