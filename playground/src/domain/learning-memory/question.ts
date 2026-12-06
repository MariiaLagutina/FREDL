// Learning-memory domain: a user's question and its history.
//
// Pure TypeScript with no React, browser or storage dependencies. Callers
// supply identifiers and timestamps so every function is deterministic.
// Timestamps are canonical UTC strings as produced by Date.toISOString(),
// for example "2026-12-06T10:00:00.000Z".
// Every function returns new frozen values and never mutates its arguments.
//
// User text is preserved verbatim: it is validated but never trimmed,
// normalized, corrected or translated here.

/** Text as the user captured it, with optional caller-supplied variants. */
export interface CapturedText {
  /** The user's original wording, stored exactly as given. */
  readonly originalText: string
  /** Language of the original text, for example a BCP 47 tag such as "ru". */
  readonly originalLanguage: string
  /** A corrected form of the original text, if one was supplied. */
  readonly correctedText?: string
  /** An English translation of the original text, if one was supplied. */
  readonly englishTranslation?: string
}

/** One wording of a question. Versions are never modified after creation. */
export interface QuestionVersion {
  readonly id: string
  readonly text: CapturedText
  /** Creation time supplied by the caller, in canonical UTC form (YYYY-MM-DDTHH:mm:ss.sssZ). */
  readonly createdAt: string
}

/** A reason the user wrote for a question (its "why now"). */
export interface QuestionContext {
  readonly id: string
  readonly reason: string
  /** Creation time supplied by the caller, in canonical UTC form (YYYY-MM-DDTHH:mm:ss.sssZ). */
  readonly createdAt: string
}

/** A user's question with its full wording and context history. */
export interface Question {
  readonly id: string
  /** All wordings in the order they were added; the first is the original. */
  readonly versions: readonly [QuestionVersion, ...QuestionVersion[]]
  /** User-written context entries in the order they were added; may be empty. */
  readonly contexts: readonly QuestionContext[]
}

/** Raised when input would create an invalid domain value. */
export class LearningMemoryValidationError extends Error {
  /** Name of the rejected input field. */
  readonly field: string

  constructor(field: string, message: string) {
    super(`${field}: ${message}`)
    this.name = 'LearningMemoryValidationError'
    this.field = field
  }
}

export interface CreateQuestionInput {
  readonly id: string
  readonly versionId: string
  readonly text: CapturedText
  readonly createdAt: string
}

export interface ReviseQuestionInput {
  readonly versionId: string
  readonly text: CapturedText
  readonly createdAt: string
}

export interface AddQuestionContextInput {
  readonly id: string
  readonly reason: string
  readonly createdAt: string
}

/** Creates a question whose only version is the user's original wording. */
export function createQuestion(input: CreateQuestionInput): Question {
  requireText('id', input.id)
  const version = createVersion(input.versionId, input.text, input.createdAt)
  return Object.freeze({
    id: input.id,
    versions: Object.freeze([version] as const),
    contexts: Object.freeze([]),
  })
}

/** Returns a copy of the question with a new wording appended as current. */
export function reviseQuestion(question: Question, input: ReviseQuestionInput): Question {
  const version = createVersion(input.versionId, input.text, input.createdAt)
  if (question.versions.some((existing) => existing.id === version.id)) {
    throw new LearningMemoryValidationError('versionId', 'must be unique within the question')
  }
  return Object.freeze({
    ...question,
    versions: Object.freeze([...question.versions, version] as const),
  })
}

/** Returns a copy of the question with a user-written context entry appended. */
export function addQuestionContext(question: Question, input: AddQuestionContextInput): Question {
  requireText('id', input.id)
  requireText('reason', input.reason)
  requireTimestamp('createdAt', input.createdAt)
  if (question.contexts.some((context) => context.id === input.id)) {
    throw new LearningMemoryValidationError('id', 'must be unique within the question contexts')
  }
  const context: QuestionContext = Object.freeze({
    id: input.id,
    reason: input.reason,
    createdAt: input.createdAt,
  })
  return Object.freeze({
    ...question,
    contexts: Object.freeze([...question.contexts, context]),
  })
}

/** Returns the first wording the user gave. */
export function getOriginalVersion(question: Question): QuestionVersion {
  return question.versions[0]
}

/** Returns the most recent wording. */
export function getCurrentVersion(question: Question): QuestionVersion {
  const current = question.versions[question.versions.length - 1]
  if (current === undefined) {
    throw new Error('Question invariant violated: a question must have at least one version')
  }
  return current
}

/**
 * Returns the text to show for the current wording: the supplied corrected
 * text when present, otherwise the original text. The English translation is
 * never used as display text.
 */
export function getDisplayText(question: Question): string {
  const { text } = getCurrentVersion(question)
  return text.correctedText ?? text.originalText
}

function createVersion(id: string, text: CapturedText, createdAt: string): QuestionVersion {
  requireText('versionId', id)
  requireTimestamp('createdAt', createdAt)
  return Object.freeze({ id, text: copyCapturedText(text), createdAt })
}

// Copies only known fields so later changes to the caller's object cannot
// affect stored history, and omits absent optional fields entirely.
function copyCapturedText(text: CapturedText): CapturedText {
  requireText('text.originalText', text.originalText)
  requireText('text.originalLanguage', text.originalLanguage)
  const copy: {
    originalText: string
    originalLanguage: string
    correctedText?: string
    englishTranslation?: string
  } = { originalText: text.originalText, originalLanguage: text.originalLanguage }
  if (text.correctedText !== undefined) {
    requireText('text.correctedText', text.correctedText)
    copy.correctedText = text.correctedText
  }
  if (text.englishTranslation !== undefined) {
    requireText('text.englishTranslation', text.englishTranslation)
    copy.englishTranslation = text.englishTranslation
  }
  return Object.freeze(copy)
}

// Rejects empty or whitespace-only strings without altering valid ones.
function requireText(field: string, value: string): void {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new LearningMemoryValidationError(field, 'must not be empty or whitespace-only')
  }
}

const CANONICAL_UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

// Accepts only the exact form produced by Date.toISOString() for years
// 0000-9999. The round trip rejects impossible calendar dates and times, such
// as 2026-02-30 or 24:00, that Date would otherwise roll over or reject.
function requireTimestamp(field: string, value: string): void {
  requireText(field, value)
  const time = CANONICAL_UTC_TIMESTAMP.test(value) ? Date.parse(value) : Number.NaN
  if (Number.isNaN(time) || new Date(time).toISOString() !== value) {
    throw new LearningMemoryValidationError(
      field,
      'must be a canonical UTC timestamp (YYYY-MM-DDTHH:mm:ss.sssZ)',
    )
  }
}
