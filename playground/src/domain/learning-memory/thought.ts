// Learning-memory domain: a user's thought and its history.
//
// A thought is a separate record from a question: a statement, observation
// or idea the user wants to keep, not something they want answered. It has
// no "why now" context and no question status.
//
// Same rules as the question model: pure TypeScript, caller-supplied
// identifiers and canonical UTC timestamps, new frozen values on every
// change, and user text preserved verbatim. The first version is the
// original wording; revisions are appended and never replace it.
//
// A thought is valid without any book, paper, passage or other source.
// Future source relationships are planned as separate records that refer to
// the thought by its ID, so they need no change to this model.

import {
  copyCapturedText,
  LearningMemoryValidationError,
  requireText,
  requireTimestamp,
  type CapturedText,
} from './captured-text.ts'

/** One wording of a thought. Versions are never modified after creation. */
export interface ThoughtVersion {
  readonly id: string
  readonly text: CapturedText
  /** Creation time supplied by the caller, in canonical UTC form (YYYY-MM-DDTHH:mm:ss.sssZ). */
  readonly createdAt: string
}

/** A user's thought with its full wording history. */
export interface Thought {
  readonly id: string
  /** All wordings in the order they were added; the first is the original. */
  readonly versions: readonly [ThoughtVersion, ...ThoughtVersion[]]
}

export interface CreateThoughtInput {
  readonly id: string
  readonly versionId: string
  readonly text: CapturedText
  readonly createdAt: string
}

export interface ReviseThoughtInput {
  readonly versionId: string
  readonly text: CapturedText
  readonly createdAt: string
}

/** Creates a thought whose only version is the user's original wording. */
export function createThought(input: CreateThoughtInput): Thought {
  requireText('id', input.id)
  const version = createVersion(input.versionId, input.text, input.createdAt)
  return Object.freeze({
    id: input.id,
    versions: Object.freeze([version] as const),
  })
}

/** Returns a copy of the thought with a new wording appended as current. */
export function reviseThought(thought: Thought, input: ReviseThoughtInput): Thought {
  const version = createVersion(input.versionId, input.text, input.createdAt)
  if (thought.versions.some((existing) => existing.id === version.id)) {
    throw new LearningMemoryValidationError('versionId', 'must be unique within the thought')
  }
  return Object.freeze({
    ...thought,
    versions: Object.freeze([...thought.versions, version] as const),
  })
}

/** Returns the first wording the user gave. */
export function getOriginalThoughtVersion(thought: Thought): ThoughtVersion {
  return thought.versions[0]
}

/** Returns the most recent wording. */
export function getCurrentThoughtVersion(thought: Thought): ThoughtVersion {
  const current = thought.versions[thought.versions.length - 1]
  if (current === undefined) {
    throw new Error('Thought invariant violated: a thought must have at least one version')
  }
  return current
}

/**
 * Returns the text to show for the current wording: the supplied corrected
 * text when present, otherwise the original text. The English translation is
 * never used as display text.
 */
export function getThoughtDisplayText(thought: Thought): string {
  const { text } = getCurrentThoughtVersion(thought)
  return text.correctedText ?? text.originalText
}

function createVersion(id: string, text: CapturedText, createdAt: string): ThoughtVersion {
  requireText('versionId', id)
  requireTimestamp('createdAt', createdAt)
  return Object.freeze({ id, text: copyCapturedText(text), createdAt })
}
