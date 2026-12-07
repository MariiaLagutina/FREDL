// Application layer for capturing a new learning-memory question.
//
// Sits between the React interface and the persistence adapter. It generates
// identifiers and canonical UTC timestamps (the domain layer never does), turns
// store results into user-facing messages and never shows a question as saved
// before persistence has succeeded.
//
// User text is passed to the domain exactly as typed: it is checked for
// content but never trimmed, corrected or translated.

import {
  addQuestionContext,
  createQuestion,
  LearningMemoryValidationError,
  type Question,
} from '../domain/learning-memory/question.ts'
import type {
  LoadQuestionsResult,
  QuestionStore,
  SaveQuestionsResult,
} from '../persistence/localQuestionStore.ts'

/** What the user typed into the New question form. */
export interface QuestionDraft {
  readonly questionText: string
  /** BCP 47 language tag chosen explicitly by the user. */
  readonly originalLanguage: string
  /** Optional; an empty or whitespace-only value means no reason was given. */
  readonly whyNow: string
}

/** Sources of identifiers and time, injected so tests are deterministic. */
export interface CaptureEnvironment {
  newId(): string
  /** Current time as a canonical UTC timestamp (Date.toISOString()). */
  now(): string
}

export const browserCaptureEnvironment: CaptureEnvironment = {
  newId: () => crypto.randomUUID(),
  now: () => new Date().toISOString(),
}

/** Languages offered in the form. English is the initial choice. */
export const ORIGINAL_LANGUAGES = [
  { tag: 'en', label: 'English' },
  { tag: 'ru', label: 'Russian' },
  { tag: 'de', label: 'German' },
  { tag: 'fr', label: 'French' },
  { tag: 'es', label: 'Spanish' },
  { tag: 'it', label: 'Italian' },
] as const

export const DEFAULT_ORIGINAL_LANGUAGE = 'en'

export function languageLabel(tag: string): string {
  return ORIGINAL_LANGUAGES.find((language) => language.tag === tag)?.label ?? tag
}

export type CollectionState =
  | { readonly status: 'ready'; readonly questions: readonly Question[] }
  /** Stored data could not be read; it is left untouched and capture is disabled. */
  | { readonly status: 'unavailable'; readonly message: string }

/** Loads the personal collection. Missing storage is an empty collection. */
export function loadCollection(store: QuestionStore): CollectionState {
  const result = store.load()
  switch (result.status) {
    case 'loaded':
      return { status: 'ready', questions: result.questions }
    case 'missing':
      return { status: 'ready', questions: [] }
    default:
      return { status: 'unavailable', message: describeLoadProblem(result) }
  }
}

export type CaptureResult =
  /** Persisted; `questions` is the full stored collection, including the new question. */
  | { readonly status: 'saved'; readonly question: Question; readonly questions: readonly Question[] }
  /** The draft cannot become a question; nothing was read or written. */
  | { readonly status: 'invalid'; readonly message: string }
  /** Persistence failed; stored data is unchanged and the draft should be kept. */
  | { readonly status: 'failed'; readonly message: string }

/**
 * Creates a question from the draft and appends it to the collection as it is
 * currently stored, so questions saved elsewhere (for example in another tab)
 * are never dropped.
 */
export function captureQuestion(
  store: QuestionStore,
  draft: QuestionDraft,
  environment: CaptureEnvironment,
): CaptureResult {
  if (isBlank(draft.questionText)) {
    return { status: 'invalid', message: 'Write a question before saving.' }
  }

  let question: Question
  try {
    const createdAt = environment.now()
    question = createQuestion({
      id: environment.newId(),
      versionId: environment.newId(),
      text: { originalText: draft.questionText, originalLanguage: draft.originalLanguage },
      createdAt,
    })
    if (!isBlank(draft.whyNow)) {
      question = addQuestionContext(question, {
        id: environment.newId(),
        reason: draft.whyNow,
        createdAt,
      })
    }
  } catch (error) {
    if (error instanceof LearningMemoryValidationError) {
      return { status: 'invalid', message: `The question could not be created (${error.message}).` }
    }
    throw error
  }

  const current = store.load()
  let stored: readonly Question[]
  if (current.status === 'loaded') {
    stored = current.questions
  } else if (current.status === 'missing') {
    stored = []
  } else {
    return { status: 'failed', message: `${describeLoadProblem(current)} Your question was not saved.` }
  }

  const questions = Object.freeze([...stored, question])
  const saved = store.save(questions)
  if (saved.status === 'saved') {
    return { status: 'saved', question, questions }
  }
  return { status: 'failed', message: describeSaveProblem(saved) }
}

export function describeLoadProblem(result: LoadQuestionsResult): string {
  switch (result.status) {
    case 'loaded':
    case 'missing':
      return ''
    case 'storage-error':
      return 'Your saved questions could not be read because browser storage is not accessible. Nothing was changed.'
    case 'corrupted':
      return (
        'Your saved questions could not be read because the stored data is damaged' +
        `${result.path === '' ? '' : ` at ${result.path}`}: ${result.message}. ` +
        'The stored data has been left untouched and nothing will be saved over it.'
      )
    case 'unsupported-schema-version':
      return (
        `Your saved questions use storage format version ${result.schemaVersion}, ` +
        'which this version of FREDL cannot read. The stored data has been left untouched ' +
        'and nothing will be saved over it.'
      )
  }
}

function describeSaveProblem(result: Exclude<SaveQuestionsResult, { status: 'saved' }>): string {
  switch (result.status) {
    case 'storage-error':
      return result.operation === 'write'
        ? 'Your question could not be saved because browser storage is unavailable or full. Your text is still in the form.'
        : 'Your question could not be saved because browser storage could not be read. Your text is still in the form.'
    case 'blocked':
      return `${describeLoadProblem(result.existing)} Your question was not saved.`
    case 'invalid-questions':
      return `Your question could not be saved because it did not pass validation (${result.message}). Your text is still in the form.`
  }
}

function isBlank(value: string): boolean {
  return value.trim() === ''
}
