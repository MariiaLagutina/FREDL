// Application layer for permanently deleting a saved learning-memory question.
//
// Deletion is permanent removal: the question record, with all its versions
// and context records, leaves the stored collection. It is not archiving and
// is unrelated to the future "No longer interested" status, which keeps the
// question.
//
// Like capture, deletion works on the collection as it is currently stored,
// so questions saved elsewhere (for example in another tab) are kept. It goes
// through the store's validated save, which never writes over stored data
// that this version cannot read. Nothing is shown as deleted before
// persistence has succeeded.

import type { Question } from '../domain/learning-memory/question.ts'
import type { QuestionStore, SaveQuestionsResult } from '../persistence/localQuestionStore.ts'
import { describeLoadProblem } from './questionCapture.ts'

export type DeleteResult =
  /** Persisted; `questions` is the full stored collection without the question. */
  | { readonly status: 'deleted'; readonly questions: readonly Question[] }
  /**
   * The question is no longer stored (for example, it was deleted in another
   * tab). Nothing was written; `questions` is the stored collection.
   */
  | { readonly status: 'not-found'; readonly questions: readonly Question[] }
  /** Persistence failed; stored data is unchanged and the question is kept. */
  | { readonly status: 'failed'; readonly message: string }

/** Removes exactly the question with this ID and persists the result. */
export function deleteQuestion(store: QuestionStore, questionId: string): DeleteResult {
  const current = store.load()
  let stored: readonly Question[]
  if (current.status === 'loaded') {
    stored = current.questions
  } else if (current.status === 'missing') {
    stored = []
  } else {
    return { status: 'failed', message: `${describeLoadProblem(current)} Your question was not deleted.` }
  }

  const questions = Object.freeze(stored.filter((question) => question.id !== questionId))
  if (questions.length === stored.length) {
    return { status: 'not-found', questions: stored }
  }

  const saved = store.save(questions)
  if (saved.status === 'saved') {
    return { status: 'deleted', questions }
  }
  return { status: 'failed', message: describeDeleteProblem(saved) }
}

function describeDeleteProblem(result: Exclude<SaveQuestionsResult, { status: 'saved' }>): string {
  switch (result.status) {
    case 'storage-error':
      return result.operation === 'write'
        ? 'Your question could not be deleted because browser storage is unavailable. It has been kept.'
        : 'Your question could not be deleted because browser storage could not be read. It has been kept.'
    case 'blocked':
      return `${describeLoadProblem(result.existing)} Your question was not deleted.`
    case 'invalid-questions':
      return `Your question could not be deleted because the remaining questions did not pass validation (${result.message}). It has been kept.`
  }
}
