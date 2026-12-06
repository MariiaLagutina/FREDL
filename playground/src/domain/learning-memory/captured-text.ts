// Learning-memory domain: values shared by questions and thoughts.
//
// Pure TypeScript with no React, browser or storage dependencies. User text
// is validated but never trimmed, normalized, corrected or translated.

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

// Copies only known fields so later changes to the caller's object cannot
// affect stored history, and omits absent optional fields entirely.
export function copyCapturedText(text: CapturedText): CapturedText {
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
export function requireText(field: string, value: string): void {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new LearningMemoryValidationError(field, 'must not be empty or whitespace-only')
  }
}

const CANONICAL_UTC_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

// Accepts only the exact form produced by Date.toISOString() for years
// 0000-9999. The round trip rejects impossible calendar dates and times, such
// as 2026-02-30 or 24:00, that Date would otherwise roll over or reject.
export function requireTimestamp(field: string, value: string): void {
  requireText(field, value)
  const time = CANONICAL_UTC_TIMESTAMP.test(value) ? Date.parse(value) : Number.NaN
  if (Number.isNaN(time) || new Date(time).toISOString() !== value) {
    throw new LearningMemoryValidationError(
      field,
      'must be a canonical UTC timestamp (YYYY-MM-DDTHH:mm:ss.sssZ)',
    )
  }
}

/**
 * True when two captured texts are identical in every field. Used to avoid
 * recording a new version when nothing has changed. Comparison is exact:
 * whitespace and letter case are part of the user's wording.
 */
export function isSameCapturedText(a: CapturedText, b: CapturedText): boolean {
  return (
    a.originalText === b.originalText &&
    a.originalLanguage === b.originalLanguage &&
    a.correctedText === b.correctedText &&
    a.englishTranslation === b.englishTranslation
  )
}
