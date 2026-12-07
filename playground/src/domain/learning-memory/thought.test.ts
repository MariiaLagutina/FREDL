import { describe, expect, it } from 'vitest'
import { LearningMemoryValidationError } from './captured-text.ts'
import {
  createThought,
  getCurrentThoughtVersion,
  getOriginalThoughtVersion,
  getThoughtDisplayText,
  reviseThought,
} from './thought.ts'

const T0 = '2026-12-06T10:00:00.000Z'
const T1 = '2026-12-06T11:00:00.000Z'

function thought() {
  return createThought({
    id: 't1',
    versionId: 'v1',
    text: { originalText: '  Retrieval feels harder\nthan rereading. ', originalLanguage: 'en' },
    createdAt: T0,
  })
}

describe('createThought', () => {
  it('keeps the original wording verbatim as the only version', () => {
    const created = thought()
    expect(created.versions).toHaveLength(1)
    expect(getOriginalThoughtVersion(created).text.originalText).toBe('  Retrieval feels harder\nthan rereading. ')
    expect(getThoughtDisplayText(created)).toBe('  Retrieval feels harder\nthan rereading. ')
  })

  it('needs no source, book or passage', () => {
    expect(Object.keys(thought()).sort()).toEqual(['id', 'versions'])
  })

  it('returns frozen values', () => {
    const created = thought()
    expect(Object.isFrozen(created)).toBe(true)
    expect(Object.isFrozen(created.versions)).toBe(true)
    expect(Object.isFrozen(created.versions[0])).toBe(true)
  })

  it.each([
    ['id', { id: ' ', versionId: 'v1', text: { originalText: 'x', originalLanguage: 'en' }, createdAt: T0 }],
    ['text.originalText', { id: 't', versionId: 'v1', text: { originalText: '  ', originalLanguage: 'en' }, createdAt: T0 }],
    ['text.originalLanguage', { id: 't', versionId: 'v1', text: { originalText: 'x', originalLanguage: '' }, createdAt: T0 }],
    ['createdAt', { id: 't', versionId: 'v1', text: { originalText: 'x', originalLanguage: 'en' }, createdAt: '2026-12-06' }],
  ])('rejects an invalid %s', (field, input) => {
    expect(() => createThought(input)).toThrow(LearningMemoryValidationError)
    expect(() => createThought(input)).toThrow(field)
  })
})

describe('reviseThought', () => {
  it('appends a version and keeps the original', () => {
    const original = thought()
    const revised = reviseThought(original, {
      versionId: 'v2',
      text: { originalText: 'Retrieval feels harder, and that is useful.', originalLanguage: 'en' },
      createdAt: T1,
    })
    expect(revised.versions.map((version) => version.id)).toEqual(['v1', 'v2'])
    expect(getOriginalThoughtVersion(revised)).toBe(original.versions[0])
    expect(getCurrentThoughtVersion(revised).text.originalText).toBe('Retrieval feels harder, and that is useful.')
    expect(original.versions).toHaveLength(1)
  })

  it('rejects a duplicate version ID', () => {
    expect(() =>
      reviseThought(thought(), { versionId: 'v1', text: { originalText: 'x', originalLanguage: 'en' }, createdAt: T1 }),
    ).toThrow('versionId')
  })
})
