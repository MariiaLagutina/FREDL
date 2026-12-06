// Shared readers for the versioned JSON storage formats of learning-memory
// records (questions and thoughts).
//
// Pure TypeScript with no React, browser or storage dependencies. Stored data
// is untrusted: these helpers check structure and report the exact location
// of a problem. Records are then rebuilt through the domain operations.

import { LearningMemoryValidationError, type CapturedText } from './captured-text.ts'

export function readSchemaVersion(data: unknown): number {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new StoredDataError('', 'must be an object')
  }
  const schemaVersion: unknown = Object.hasOwn(data, 'schemaVersion')
    ? (data as Record<string, unknown>)['schemaVersion']
    : undefined
  if (typeof schemaVersion !== 'number' || !Number.isInteger(schemaVersion)) {
    throw new StoredDataError('schemaVersion', 'must be an integer')
  }
  return schemaVersion
}

export function serializeCapturedText(text: CapturedText): Record<string, string> {
  const stored: Record<string, string> = {
    originalText: text.originalText,
    originalLanguage: text.originalLanguage,
  }
  if (text.correctedText !== undefined) {
    stored['correctedText'] = text.correctedText
  }
  if (text.englishTranslation !== undefined) {
    stored['englishTranslation'] = text.englishTranslation
  }
  return stored
}

export function readVersion(
  value: unknown,
  path: string,
): { id: string; text: CapturedText; createdAt: string } {
  const version = readObject(value, path, ['id', 'text', 'createdAt'])
  return {
    id: readString(version['id'], `${path}.id`),
    text: readCapturedText(version['text'], `${path}.text`),
    createdAt: readString(version['createdAt'], `${path}.createdAt`),
  }
}

export function readCapturedText(value: unknown, path: string): CapturedText {
  const text = readObject(value, path, [
    'originalText',
    'originalLanguage',
    'correctedText',
    'englishTranslation',
  ])
  const captured: {
    originalText: string
    originalLanguage: string
    correctedText?: string
    englishTranslation?: string
  } = {
    originalText: readString(text['originalText'], `${path}.originalText`),
    originalLanguage: readString(text['originalLanguage'], `${path}.originalLanguage`),
  }
  if (Object.hasOwn(text, 'correctedText')) {
    captured.correctedText = readString(text['correctedText'], `${path}.correctedText`)
  }
  if (Object.hasOwn(text, 'englishTranslation')) {
    captured.englishTranslation = readString(text['englishTranslation'], `${path}.englishTranslation`)
  }
  return captured
}

// Unknown properties are rejected rather than ignored, so that restoring and
// saving again can never silently drop stored information.
export function readObject(value: unknown, path: string, allowedKeys: readonly string[]): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new StoredDataError(path, 'must be an object')
  }
  for (const key of Object.keys(value)) {
    if (!allowedKeys.includes(key)) {
      throw new StoredDataError(joinPath(path, key), 'unexpected property')
    }
  }
  return value as Record<string, unknown>
}

export function readArray(value: unknown, path: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new StoredDataError(path, 'must be an array')
  }
  return value
}

export function readString(value: unknown, path: string): string {
  if (typeof value !== 'string') {
    throw new StoredDataError(path, 'must be a string')
  }
  return value
}

// Runs a domain operation and reports its validation error at the record
// path; the domain message names the rejected field.
export function applyDomain<T>(path: string, operation: () => T): T {
  try {
    return operation()
  } catch (error) {
    if (error instanceof LearningMemoryValidationError) {
      throw new StoredDataError(path, error.message)
    }
    throw error
  }
}

export function joinPath(path: string, key: string): string {
  return path === '' ? key : `${path}.${key}`
}

export class StoredDataError extends Error {
  readonly path: string

  constructor(path: string, message: string) {
    super(message)
    this.name = 'StoredDataError'
    this.path = path
  }
}
