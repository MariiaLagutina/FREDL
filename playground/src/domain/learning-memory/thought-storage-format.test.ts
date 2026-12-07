import { describe, expect, it } from 'vitest'
import { serializeQuestions } from './storage-format.ts'
import { deserializeThoughts, serializeThoughts } from './thought-storage-format.ts'
import { createThought, reviseThought } from './thought.ts'

const revised = reviseThought(
  createThought({
    id: 't1',
    versionId: 'v1',
    text: { originalText: 'Мысль на русском', originalLanguage: 'ru' },
    createdAt: '2026-12-06T10:00:00.000Z',
  }),
  { versionId: 'v2', text: { originalText: 'Revised thought', originalLanguage: 'en' }, createdAt: '2026-12-06T11:00:00.000Z' },
)

describe('thought storage format', () => {
  it('round-trips thoughts with their full version history and languages', () => {
    const result = deserializeThoughts(serializeThoughts([revised]))
    expect(result).toEqual({ ok: true, thoughts: [revised] })
    expect(result.ok && Object.isFrozen(result.thoughts[0])).toBe(true)
  })

  it('round-trips an empty collection', () => {
    expect(deserializeThoughts(serializeThoughts([]))).toEqual({ ok: true, thoughts: [] })
  })

  it('reports malformed JSON', () => {
    expect(deserializeThoughts('{oops')).toMatchObject({ ok: false, error: 'malformed-json' })
  })

  it('reports an unsupported schema version before checking the structure', () => {
    expect(deserializeThoughts('{"schemaVersion":2,"anything":true}')).toEqual({
      ok: false,
      error: 'unsupported-schema-version',
      schemaVersion: 2,
    })
  })

  it('does not accept a question collection as thoughts', () => {
    expect(deserializeThoughts(serializeQuestions([]))).toMatchObject({ ok: false, error: 'invalid-data', path: 'questions' })
  })

  it('rejects unknown properties instead of dropping them', () => {
    const stored = JSON.parse(serializeThoughts([revised]))
    stored.thoughts[0].source = 'book-1'
    expect(deserializeThoughts(JSON.stringify(stored))).toMatchObject({
      ok: false,
      error: 'invalid-data',
      path: 'thoughts[0].source',
    })
  })

  it('reports invalid records with their location', () => {
    const stored = JSON.parse(serializeThoughts([revised]))
    stored.thoughts[0].versions[1].createdAt = 'yesterday'
    expect(deserializeThoughts(JSON.stringify(stored))).toMatchObject({
      ok: false,
      error: 'invalid-data',
      path: 'thoughts[0].versions[1]',
    })
  })

  it('rejects a thought without versions and duplicate thought IDs', () => {
    expect(deserializeThoughts('{"schemaVersion":1,"thoughts":[{"id":"t","versions":[]}]}')).toMatchObject({
      ok: false,
      path: 'thoughts[0].versions',
    })
    const stored = JSON.parse(serializeThoughts([revised, revised]))
    expect(deserializeThoughts(JSON.stringify(stored))).toMatchObject({ ok: false, path: 'thoughts[1].id' })
  })
})
