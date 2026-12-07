// Versioned JSON storage format for collections of learning-memory thoughts.
//
// Independent of the question format: thoughts have their own root property,
// schema version and storage key, so either collection can evolve or fail to
// load without affecting the other. Stored data is untrusted: every record is
// checked structurally and rebuilt through the domain operations.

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
import { createThought, reviseThought, type Thought } from './thought.ts'

/** The only schema version this code reads and writes. */
export const THOUGHT_STORAGE_SCHEMA_VERSION = 1

export type DeserializeThoughtsResult =
  | { readonly ok: true; readonly thoughts: readonly Thought[] }
  | {
      readonly ok: false
      readonly error: 'malformed-json' | 'invalid-data'
      /** Location of the problem, for example "thoughts[0].versions[1].createdAt". */
      readonly path: string
      readonly message: string
    }
  | {
      readonly ok: false
      readonly error: 'unsupported-schema-version'
      readonly schemaVersion: number
    }

/** Serializes thoughts into the version 1 storage format. */
export function serializeThoughts(thoughts: readonly Thought[]): string {
  return JSON.stringify({
    schemaVersion: THOUGHT_STORAGE_SCHEMA_VERSION,
    thoughts: thoughts.map((thought) => ({
      id: thought.id,
      versions: thought.versions.map((version) => ({
        id: version.id,
        text: serializeCapturedText(version.text),
        createdAt: version.createdAt,
      })),
    })),
  })
}

/**
 * Parses and validates stored JSON. Never throws for bad input: every failure
 * is reported as a result so callers cannot mistake it for an empty collection.
 */
export function deserializeThoughts(json: string): DeserializeThoughtsResult {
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
    const schemaVersion = readSchemaVersion(data)
    if (schemaVersion !== THOUGHT_STORAGE_SCHEMA_VERSION) {
      return { ok: false, error: 'unsupported-schema-version', schemaVersion }
    }
    const root = readObject(data, '', ['schemaVersion', 'thoughts'])
    const records = readArray(root['thoughts'], 'thoughts')
    const seenIds = new Set<string>()
    const thoughts = records.map((record, index) => {
      const thought = restoreThought(record, `thoughts[${index}]`)
      if (seenIds.has(thought.id)) {
        throw new StoredDataError(`thoughts[${index}].id`, 'duplicate thought identifier')
      }
      seenIds.add(thought.id)
      return thought
    })
    return { ok: true, thoughts: Object.freeze(thoughts) }
  } catch (error) {
    if (error instanceof StoredDataError) {
      return { ok: false, error: 'invalid-data', path: error.path, message: error.message }
    }
    throw error
  }
}

function restoreThought(value: unknown, path: string): Thought {
  const record = readObject(value, path, ['id', 'versions'])
  const versions = readArray(record['versions'], `${path}.versions`)
  const [first, ...revisions] = versions
  if (first === undefined) {
    throw new StoredDataError(`${path}.versions`, 'must contain at least one version')
  }

  let thought = applyDomain(path, () => {
    const version = readVersion(first, `${path}.versions[0]`)
    return createThought({
      id: readString(record['id'], `${path}.id`),
      versionId: version.id,
      text: version.text,
      createdAt: version.createdAt,
    })
  })
  revisions.forEach((value, offset) => {
    const versionPath = `${path}.versions[${offset + 1}]`
    const version = readVersion(value, versionPath)
    thought = applyDomain(versionPath, () =>
      reviseThought(thought, { versionId: version.id, text: version.text, createdAt: version.createdAt }),
    )
  })
  return thought
}
