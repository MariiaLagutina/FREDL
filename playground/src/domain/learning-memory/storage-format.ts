// Versioned JSON storage format for collections of learning-memory questions.
//
// Pure TypeScript with no React, browser or storage dependencies. Stored data
// is treated as untrusted: every record is checked structurally and then
// rebuilt through the domain operations, so restored questions satisfy the
// same invariants and immutability as newly created ones.

import { addQuestionContext, createQuestion, reviseQuestion, type Question } from './question.ts'
import {
  applyDomain,
  readArray,
  readObject,
  readSchemaVersion,
  readString,
  readVersion,
  serializeCapturedText,
  StoredDataError,
} from './stored-data.ts'

/** The only schema version this code reads and writes. */
export const QUESTION_STORAGE_SCHEMA_VERSION = 1

export type DeserializeQuestionsResult =
  | { readonly ok: true; readonly questions: readonly Question[] }
  | {
      readonly ok: false
      readonly error: 'malformed-json' | 'invalid-data'
      /** Location of the problem, for example "questions[0].versions[1].createdAt". */
      readonly path: string
      readonly message: string
    }
  | {
      readonly ok: false
      readonly error: 'unsupported-schema-version'
      readonly schemaVersion: number
    }

/** Serializes questions into the version 1 storage format. */
export function serializeQuestions(questions: readonly Question[]): string {
  return JSON.stringify({
    schemaVersion: QUESTION_STORAGE_SCHEMA_VERSION,
    questions: questions.map((question) => ({
      id: question.id,
      versions: question.versions.map((version) => ({
        id: version.id,
        text: serializeCapturedText(version.text),
        createdAt: version.createdAt,
      })),
      contexts: question.contexts.map((context) => ({
        id: context.id,
        reason: context.reason,
        createdAt: context.createdAt,
      })),
    })),
  })
}

/**
 * Parses and validates stored JSON. Never throws for bad input: every failure
 * is reported as a result so callers cannot mistake it for an empty collection.
 */
export function deserializeQuestions(json: string): DeserializeQuestionsResult {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch (error) {
    return {
      ok: false,
      error: 'malformed-json',
      path: '',
      message: error instanceof Error ? error.message : 'invalid JSON',
    }
  }

  try {
    // The schema version is read before any version-specific structure check,
    // so data written by another version is reported as such, whatever shape
    // its other root properties have.
    const schemaVersion = readSchemaVersion(data)
    if (schemaVersion !== QUESTION_STORAGE_SCHEMA_VERSION) {
      return { ok: false, error: 'unsupported-schema-version', schemaVersion }
    }
    const root = readObject(data, '', ['schemaVersion', 'questions'])
    const records = readArray(root['questions'], 'questions')
    const seenIds = new Set<string>()
    const questions = records.map((record, index) => {
      const question = restoreQuestion(record, `questions[${index}]`)
      if (seenIds.has(question.id)) {
        throw new StoredDataError(`questions[${index}].id`, 'duplicate question identifier')
      }
      seenIds.add(question.id)
      return question
    })
    return { ok: true, questions: Object.freeze(questions) }
  } catch (error) {
    if (error instanceof StoredDataError) {
      return { ok: false, error: 'invalid-data', path: error.path, message: error.message }
    }
    throw error
  }
}

function restoreQuestion(value: unknown, path: string): Question {
  const record = readObject(value, path, ['id', 'versions', 'contexts'])
  const versions = readArray(record['versions'], `${path}.versions`)
  const contexts = readArray(record['contexts'], `${path}.contexts`)
  const [first, ...revisions] = versions
  if (first === undefined) {
    throw new StoredDataError(`${path}.versions`, 'must contain at least one version')
  }

  let question = applyDomain(path, () => {
    const version = readVersion(first, `${path}.versions[0]`)
    return createQuestion({
      id: readString(record['id'], `${path}.id`),
      versionId: version.id,
      text: version.text,
      createdAt: version.createdAt,
    })
  })
  revisions.forEach((value, offset) => {
    const versionPath = `${path}.versions[${offset + 1}]`
    const version = readVersion(value, versionPath)
    question = applyDomain(versionPath, () =>
      reviseQuestion(question, { versionId: version.id, text: version.text, createdAt: version.createdAt }),
    )
  })
  contexts.forEach((value, index) => {
    const contextPath = `${path}.contexts[${index}]`
    const context = readObject(value, contextPath, ['id', 'reason', 'createdAt'])
    const input = {
      id: readString(context['id'], `${contextPath}.id`),
      reason: readString(context['reason'], `${contextPath}.reason`),
      createdAt: readString(context['createdAt'], `${contextPath}.createdAt`),
    }
    question = applyDomain(contextPath, () => addQuestionContext(question, input))
  })
  return question
}
