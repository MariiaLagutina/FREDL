// localStorage adapter for learning-memory thoughts.
//
// Mirrors the question adapter (localQuestionStore.ts) with its own key and
// format, so questions and thoughts are stored and validated independently:
// a problem in one collection never blocks or overwrites the other.
//
// Kept outside the domain layer. The storage is obtained through an injected
// accessor, so tests can supply a fake and a browser that blocks access to
// localStorage is reported instead of crashing.
//
// Loading never writes. Saving never overwrites stored data that cannot be
// read by this version, so corrupted or newer data is never silently replaced.

import {
  deserializeThoughts,
  serializeThoughts,
} from '../domain/learning-memory/thought-storage-format.ts'
import type { Thought } from '../domain/learning-memory/thought.ts'
import type { KeyValueStorage } from './localQuestionStore.ts'

/** Dedicated key, separate from the question collection. */
export const THOUGHT_STORAGE_KEY = 'fredl.learning-memory.thoughts'

export type LoadThoughtsResult =
  | { readonly status: 'loaded'; readonly thoughts: readonly Thought[] }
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

export type SaveThoughtsResult =
  | { readonly status: 'saved' }
  /** Existing stored data is corrupted or uses another schema; it was left untouched. */
  | { readonly status: 'blocked'; readonly existing: LoadThoughtsResult }
  /** The thoughts could not be serialized or did not pass validation; stored data was left untouched. */
  | { readonly status: 'invalid-thoughts'; readonly path: string; readonly message: string }
  | { readonly status: 'storage-error'; readonly operation: 'read' | 'write'; readonly error: unknown }

export interface ThoughtStore {
  load(): LoadThoughtsResult
  save(thoughts: readonly Thought[]): SaveThoughtsResult
}

/**
 * Creates a thought store. By default it uses the browser's localStorage;
 * reading that property can itself throw, so it is accessed only inside the
 * store operations.
 */
export function createLocalThoughtStore(
  getStorage: () => KeyValueStorage = () => globalThis.localStorage,
  key: string = THOUGHT_STORAGE_KEY,
): ThoughtStore {
  function load(): LoadThoughtsResult {
    let stored: string | null
    try {
      stored = getStorage().getItem(key)
    } catch (error) {
      return { status: 'storage-error', operation: 'read', error }
    }
    if (stored === null) {
      return { status: 'missing' }
    }
    const result = deserializeThoughts(stored)
    if (result.ok) {
      return { status: 'loaded', thoughts: result.thoughts }
    }
    if (result.error === 'unsupported-schema-version') {
      return { status: 'unsupported-schema-version', schemaVersion: result.schemaVersion }
    }
    return { status: 'corrupted', reason: result.error, path: result.path, message: result.message }
  }

  function save(thoughts: readonly Thought[]): SaveThoughtsResult {
    const existing = load()
    if (existing.status === 'storage-error') {
      return existing
    }
    if (existing.status === 'corrupted' || existing.status === 'unsupported-schema-version') {
      return { status: 'blocked', existing }
    }

    let serialized: string
    try {
      serialized = serializeThoughts(thoughts)
    } catch (error) {
      // Only inputs that bypass the Thought type can make serialization throw.
      return {
        status: 'invalid-thoughts',
        path: '',
        message: `serialization failed: ${error instanceof Error ? error.message : String(error)}`,
      }
    }
    // Write only data that this version can read back.
    const check = deserializeThoughts(serialized)
    if (!check.ok) {
      if (check.error === 'unsupported-schema-version') {
        throw new Error('Storage format invariant violated: serializer wrote an unsupported schema version')
      }
      return { status: 'invalid-thoughts', path: check.path, message: check.message }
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
