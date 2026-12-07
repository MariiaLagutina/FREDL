// Application layer for editing a saved learning-memory question.
//
// Editing never rewrites history. A changed wording or language is appended
// as a new version, so the original wording and every earlier version are
// kept. A changed "Why now?" reason is appended as a new context record.
// When nothing has changed, nothing is written and no version is added.
//
// Like capture and deletion, editing works on the collection as it is
// currently stored and goes through the store's validated save, which never
// writes over stored data this version cannot read. Nothing is shown as
// saved before persistence has succeeded.

import {
  addQuestionContext,
  getCurrentVersion,
  LearningMemoryValidationError,
  reviseQuestion,
  type CapturedText,
  type Question,
} from '../domain/learning-memory/question.ts'
import type { QuestionStore } from '../persistence/localQuestionStore.ts'
import {
  describeLoadProblem,
  type CaptureEnvironment,
  type QuestionDraft,
} from './questionCapture.ts'

/** The expanded editor's starting content: the current wording and latest reason. */
export function questionToDraft(question: Question): QuestionDraft {
  const { text } = getCurrentVersion(question)
  return {
    questionText: text.originalText,
    originalLanguage: text.originalLanguage,
    whyNow: question.contexts[question.contexts.length - 1]?.reason ?? '',
  }
}

export type EditQuestionResult =
  /** Persisted; `questions` is the full stored collection with the edited question. */
  | { readonly status: 'saved'; readonly question: Question; readonly questions: readonly Question[] }
  /** The draft matches the stored question; nothing was written. */
  | { readonly status: 'unchanged' }
  /** The draft cannot be saved; nothing was written. */
  | { readonly status: 'invalid'; readonly message: string }
  /** The question is no longer stored; nothing was written. */
  | { readonly status: 'not-found'; readonly message: string; readonly questions: readonly Question[] }
  /** Persistence failed; stored data is unchanged and the draft should be kept. */
  | { readonly status: 'failed'; readonly message: string }

export function editQuestion(
  store: QuestionStore,
  questionId: string,
  draft: QuestionDraft,
  environment: CaptureEnvironment,
): EditQuestionResult {
  if (draft.questionText.trim() === '') {
    return { status: 'invalid', message: 'Write a question before saving.' }
  }

  const current = store.load()
  let stored: readonly Question[]
  if (current.status === 'loaded') {
    stored = current.questions
  } else if (current.status === 'missing') {
    stored = []
  } else {
    return { status: 'failed', message: `${describeLoadProblem(current)} Your changes were not saved.` }
  }

  const original = stored.find((question) => question.id === questionId)
  if (original === undefined) {
    return {
      status: 'not-found',
      message: 'This question is no longer saved, so your changes could not be applied. Your text is still in the form.',
      questions: stored,
    }
  }

  let updated = original
  try {
    const createdAt = environment.now()
    // Only the original wording and language are editable. Unchanged, they keep
    // the current version as it is, with any corrected text or translation.
    // A new version carries only what the user typed: derived text made for the
    // earlier wording would be stale.
    const text: CapturedText = { originalText: draft.questionText, originalLanguage: draft.originalLanguage }
    if (!isSameOriginal(getCurrentVersion(original).text, text)) {
      updated = reviseQuestion(updated, { versionId: environment.newId(), text, createdAt })
    }
    const latestReason = original.contexts[original.contexts.length - 1]?.reason
    // A cleared reason never removes earlier context records.
    if (draft.whyNow.trim() !== '' && draft.whyNow !== latestReason) {
      updated = addQuestionContext(updated, { id: environment.newId(), reason: draft.whyNow, createdAt })
    }
  } catch (error) {
    if (error instanceof LearningMemoryValidationError) {
      return { status: 'invalid', message: `The question could not be updated (${error.message}).` }
    }
    throw error
  }

  if (updated === original) {
    return { status: 'unchanged' }
  }

  const questions = Object.freeze(stored.map((question) => (question.id === questionId ? updated : question)))
  const saved = store.save(questions)
  if (saved.status === 'saved') {
    return { status: 'saved', question: updated, questions }
  }
  switch (saved.status) {
    case 'storage-error':
      return {
        status: 'failed',
        message: 'Your changes could not be saved because browser storage is unavailable. Your text is still in the form.',
      }
    case 'blocked':
      return { status: 'failed', message: `${describeLoadProblem(saved.existing)} Your changes were not saved.` }
    case 'invalid-questions':
      return {
        status: 'failed',
        message: `Your changes could not be saved because they did not pass validation (${saved.message}). Your text is still in the form.`,
      }
  }
}

/** True when the editable fields, the original wording and its language, are unchanged. */
function isSameOriginal(current: CapturedText, edited: CapturedText): boolean {
  return current.originalText === edited.originalText && current.originalLanguage === edited.originalLanguage
}
