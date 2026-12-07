// localStorage adapter for learning-memory questions.
//
// Kept outside the domain layer. The storage is obtained through an injected
// accessor, so tests can supply a fake and a browser that blocks access to
// localStorage is reported instead of crashing.
//
// Loading never writes. Saving never overwrites stored data that cannot be
// read by this version, so corrupted or newer data is never silently replaced.

import {
  deserializeQuestions,
  serializeQuestions,
} from '../domain/learning-memory/storage-format.ts'
import type { Question } from '../domain/learning-memory/question.ts'

/** Dedicated key, separate from the manual prototype's "fredl-proto-v1". */
export const QUESTION_STORAGE_KEY = 'fredl.learning-memory.questions'

/** The subset of the Web Storage API this adapter uses. */
export interface KeyValueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export type LoadQuestionsResult =
  | { readonly status: 'loaded'; readonly questions: readonly Question[] }
  /** Nothing has been stored under the key yet. */
  | { readonly status: 'missing' }
  | {
      readonly status: 'corrupted'
      readonly reason: 'malformed-json' | 'invalid-data'
      readonly path: string
      readonly message: string
    }
  | { readonly status: 'unsupported-schema-version'; readonly schemaVersion: number }
  | { readonly status: 'storage-error'; readonly operation: 'read'; readonly error: unknown }

export type SaveQuestionsResult =
  | { readonly status: 'saved' }
  /** Existing stored data is corrupted or uses another schema; it was left untouched. */
  | { readonly status: 'blocked'; readonly existing: LoadQuestionsResult }
  /** The questions could not be serialized or did not pass validation; stored data was left untouched. */
  | { readonly status: 'invalid-questions'; readonly path: string; readonly message: string }
  | { readonly status: 'storage-error'; readonly operation: 'read' | 'write'; readonly error: unknown }

export interface QuestionStore {
  load(): LoadQuestionsResult
  save(questions: readonly Question[]): SaveQuestionsResult
}

/**
 * Creates a question store. By default it uses the browser's localStorage;
 * reading that property can itself throw, so it is accessed only inside the
 * store operations.
 */
export function createLocalQuestionStore(
  getStorage: () => KeyValueStorage = () => globalThis.localStorage,
  key: string = QUESTION_STORAGE_KEY,
): QuestionStore {
  function load(): LoadQuestionsResult {
    let stored: string | null
    try {
      stored = getStorage().getItem(key)
    } catch (error) {
      return { status: 'storage-error', operation: 'read', error }
    }
    if (stored === null) {
      return { status: 'missing' }
    }
    const result = deserializeQuestions(stored)
    if (result.ok) {
      return { status: 'loaded', questions: result.questions }
    }
    if (result.error === 'unsupported-schema-version') {
      return { status: 'unsupported-schema-version', schemaVersion: result.schemaVersion }
    }
    return { status: 'corrupted', reason: result.error, path: result.path, message: result.message }
  }

  function save(questions: readonly Question[]): SaveQuestionsResult {
    const existing = load()
    if (existing.status === 'storage-error') {
      return existing
    }
    if (existing.status === 'corrupted' || existing.status === 'unsupported-schema-version') {
      return { status: 'blocked', existing }
    }

    let serialized: string
    try {
      serialized = serializeQuestions(questions)
    } catch (error) {
      // Only inputs that bypass the Question type can make serialization throw.
      return {
        status: 'invalid-questions',
        path: '',
        message: `serialization failed: ${error instanceof Error ? error.message : String(error)}`,
      }
    }
    // Write only data that this version can read back.
    const check = deserializeQuestions(serialized)
    if (!check.ok) {
      if (check.error === 'unsupported-schema-version') {
        throw new Error('Storage format invariant violated: serializer wrote an unsupported schema version')
      }
      return { status: 'invalid-questions', path: check.path, message: check.message }
    }

    try {
      getStorage().setItem(key, serialized)
    } catch (error) {
      return { status: 'storage-error', operation: 'write', error }
    }
    return { status: 'saved' }
  }

  return { load, save }
}
