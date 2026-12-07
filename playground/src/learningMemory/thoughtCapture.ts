// Application layer for learning-memory thoughts: load, capture, edit and
// delete.
//
// Follows the question workflow: identifiers and canonical UTC timestamps are
// generated here (never in the domain), every change re-reads the collection
// as it is currently stored, goes through the store's validated save, and is
// shown only after persistence has succeeded. User text is passed to the
// domain exactly as typed.
//
// Editing appends a new version when the wording or language changes and
// writes nothing otherwise. Deletion is permanent removal of the thought and
// all its versions.

import { LearningMemoryValidationError, type CapturedText } from '../domain/learning-memory/captured-text.ts'
import {
  createThought,
  getCurrentThoughtVersion,
  reviseThought,
  type Thought,
} from '../domain/learning-memory/thought.ts'
import type { LoadThoughtsResult, SaveThoughtsResult, ThoughtStore } from '../persistence/localThoughtStore.ts'
import type { CaptureEnvironment } from './questionCapture.ts'

/** What the user typed into the thought editor. */
export interface ThoughtDraft {
  readonly text: string
  /** BCP 47 language tag chosen explicitly by the user. */
  readonly originalLanguage: string
}

export type ThoughtCollectionState =
  | { readonly status: 'ready'; readonly thoughts: readonly Thought[] }
  /** Stored data could not be read; it is left untouched and capture is disabled. */
  | { readonly status: 'unavailable'; readonly message: string }

/** Loads the thought collection. Missing storage is an empty collection. */
export function loadThoughtCollection(store: ThoughtStore): ThoughtCollectionState {
  const result = store.load()
  switch (result.status) {
    case 'loaded':
      return { status: 'ready', thoughts: result.thoughts }
    case 'missing':
      return { status: 'ready', thoughts: [] }
    default:
      return { status: 'unavailable', message: describeThoughtLoadProblem(result) }
  }
}

/** The expanded editor's starting content for an existing thought. */
export function thoughtToDraft(thought: Thought): ThoughtDraft {
  const { text } = getCurrentThoughtVersion(thought)
  return { text: text.originalText, originalLanguage: text.originalLanguage }
}

export type ThoughtChangeResult =
  /** Persisted; `thoughts` is the full stored collection after the change. */
  | { readonly status: 'saved'; readonly thought: Thought; readonly thoughts: readonly Thought[] }
  /** Editing only: the draft matches the stored thought; nothing was written. */
  | { readonly status: 'unchanged' }
  /** The draft cannot be saved; nothing was read or written. */
  | { readonly status: 'invalid'; readonly message: string }
  /** Editing only: the thought is no longer stored; nothing was written. */
  | { readonly status: 'not-found'; readonly message: string; readonly thoughts: readonly Thought[] }
  /** Persistence failed; stored data is unchanged and the draft should be kept. */
  | { readonly status: 'failed'; readonly message: string }

/** Creates a thought from the draft and appends it to the stored collection. */
export function captureThought(
  store: ThoughtStore,
  draft: ThoughtDraft,
  environment: CaptureEnvironment,
): ThoughtChangeResult {
  if (draft.text.trim() === '') {
    return { status: 'invalid', message: 'Write a thought before saving.' }
  }
  let thought: Thought
  try {
    thought = createThought({
      id: environment.newId(),
      versionId: environment.newId(),
      text: { originalText: draft.text, originalLanguage: draft.originalLanguage },
      createdAt: environment.now(),
    })
  } catch (error) {
    if (error instanceof LearningMemoryValidationError) {
      return { status: 'invalid', message: `The thought could not be created (${error.message}).` }
    }
    throw error
  }

  const stored = readStored(store, 'Your thought was not saved.')
  if (typeof stored === 'string') {
    return { status: 'failed', message: stored }
  }
  const thoughts = Object.freeze([...stored, thought])
  return persist(store, thoughts, thought, 'Your thought could not be saved', 'Your thought was not saved.')
}

/** Appends a new version when the wording or language changed. */
export function editThought(
  store: ThoughtStore,
  thoughtId: string,
  draft: ThoughtDraft,
  environment: CaptureEnvironment,
): ThoughtChangeResult {
  if (draft.text.trim() === '') {
    return { status: 'invalid', message: 'Write a thought before saving.' }
  }
  const stored = readStored(store, 'Your changes were not saved.')
  if (typeof stored === 'string') {
    return { status: 'failed', message: stored }
  }
  const original = stored.find((thought) => thought.id === thoughtId)
  if (original === undefined) {
    return {
      status: 'not-found',
      message: 'This thought is no longer saved, so your changes could not be applied. Your text is still in the form.',
      thoughts: stored,
    }
  }

  // Unchanged wording and language keep the current version, with any
  // corrected text or translation. A new version carries only what the user
  // typed, never derived text made for the earlier wording.
  const text: CapturedText = { originalText: draft.text, originalLanguage: draft.originalLanguage }
  if (isSameOriginal(getCurrentThoughtVersion(original).text, text)) {
    return { status: 'unchanged' }
  }
  let updated: Thought
  try {
    updated = reviseThought(original, { versionId: environment.newId(), text, createdAt: environment.now() })
  } catch (error) {
    if (error instanceof LearningMemoryValidationError) {
      return { status: 'invalid', message: `The thought could not be updated (${error.message}).` }
    }
    throw error
  }
  const thoughts = Object.freeze(stored.map((thought) => (thought.id === thoughtId ? updated : thought)))
  return persist(store, thoughts, updated, 'Your changes could not be saved', 'Your changes were not saved.')
}

export type DeleteThoughtResult =
  | { readonly status: 'deleted'; readonly thoughts: readonly Thought[] }
  /** Already gone (for example, deleted in another tab); nothing was written. */
  | { readonly status: 'not-found'; readonly thoughts: readonly Thought[] }
  /** Persistence failed; stored data is unchanged and the thought is kept. */
  | { readonly status: 'failed'; readonly message: string }

/** Permanently removes exactly the thought with this ID, with all its versions. */
export function deleteThought(store: ThoughtStore, thoughtId: string): DeleteThoughtResult {
  const stored = readStored(store, 'Your thought was not deleted.')
  if (typeof stored === 'string') {
    return { status: 'failed', message: stored }
  }
  const thoughts = Object.freeze(stored.filter((thought) => thought.id !== thoughtId))
  if (thoughts.length === stored.length) {
    return { status: 'not-found', thoughts: stored }
  }
  const saved = store.save(thoughts)
  if (saved.status === 'saved') {
    return { status: 'deleted', thoughts }
  }
  return { status: 'failed', message: describeDeleteProblem(saved) }
}

function describeDeleteProblem(result: Exclude<SaveThoughtsResult, { status: 'saved' }>): string {
  switch (result.status) {
    case 'storage-error':
      return result.operation === 'write'
        ? 'Your thought could not be deleted because browser storage is unavailable. It has been kept.'
        : 'Your thought could not be deleted because browser storage could not be read. It has been kept.'
    case 'blocked':
      return `${describeThoughtLoadProblem(result.existing)} Your thought was not deleted.`
    case 'invalid-thoughts':
      return `Your thought could not be deleted because the remaining thoughts did not pass validation (${result.message}). It has been kept.`
  }
}

export function describeThoughtLoadProblem(result: LoadThoughtsResult): string {
  switch (result.status) {
    case 'loaded':
    case 'missing':
      return ''
    case 'storage-error':
      return 'Your saved thoughts could not be read because browser storage is not accessible. Nothing was changed.'
    case 'corrupted':
      return (
        'Your saved thoughts could not be read because the stored data is damaged' +
        `${result.path === '' ? '' : ` at ${result.path}`}: ${result.message}. ` +
        'The stored data has been left untouched and nothing will be saved over it.'
      )
    case 'unsupported-schema-version':
      return (
        `Your saved thoughts use storage format version ${result.schemaVersion}, ` +
        'which this version of FREDL cannot read. The stored data has been left untouched ' +
        'and nothing will be saved over it.'
      )
  }
}

/** The stored collection, or a user-facing message when it cannot be read. */
function readStored(store: ThoughtStore, consequence: string): readonly Thought[] | string {
  const current = store.load()
  if (current.status === 'loaded') {
    return current.thoughts
  }
  if (current.status === 'missing') {
    return []
  }
  return `${describeThoughtLoadProblem(current)} ${consequence}`
}

function persist(
  store: ThoughtStore,
  thoughts: readonly Thought[],
  thought: Thought,
  failure: string,
  notSaved: string,
): ThoughtChangeResult {
  const saved = store.save(thoughts)
  if (saved.status === 'saved') {
    return { status: 'saved', thought, thoughts }
  }
  return { status: 'failed', message: describeSaveProblem(saved, failure, notSaved) }
}

function describeSaveProblem(
  result: Exclude<SaveThoughtsResult, { status: 'saved' }>,
  failure: string,
  notSaved: string,
): string {
  switch (result.status) {
    case 'storage-error':
      return `${failure} because browser storage is unavailable or full. Your text is still in the form.`
    case 'blocked':
      return `${describeThoughtLoadProblem(result.existing)} ${notSaved}`
    case 'invalid-thoughts':
      return `${failure} because it did not pass validation (${result.message}). Your text is still in the form.`
  }
}

/** True when the editable fields, the original wording and its language, are unchanged. */
function isSameOriginal(current: CapturedText, edited: CapturedText): boolean {
  return current.originalText === edited.originalText && current.originalLanguage === edited.originalLanguage
}
