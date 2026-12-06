import { describe, expect, it } from 'vitest'
import {
  addQuestionContext,
  createQuestion,
  getCurrentVersion,
  getOriginalVersion,
  reviseQuestion,
  type Question,
} from './question.ts'
import { deserializeQuestions, serializeQuestions } from './storage-format.ts'

const T0 = '2026-12-06T10:00:00.000Z'
const T1 = '2026-12-06T11:00:00.000Z'
const T2 = '2026-12-06T12:00:00.000Z'

function restore(json: string): readonly Question[] {
  const result = deserializeQuestions(json)
  if (!result.ok) {
    throw new Error(`expected a valid collection, got ${JSON.stringify(result)}`)
  }
  return result.questions
}

function sampleQuestions(): readonly Question[] {
  let first = createQuestion({
    id: 'q-1',
    versionId: 'v-1',
    text: {
      originalText: '  почему эмбединги дрейфуют \n',
      originalLanguage: 'ru',
      correctedText: 'Почему эмбеддинги дрейфуют?',
      englishTranslation: 'Why do embeddings drift?',
    },
    createdAt: T0,
  })
  first = reviseQuestion(first, {
    versionId: 'v-2',
    text: { originalText: 'Почему дрейфуют векторы BM25 и MiniLM?', originalLanguage: 'ru' },
    createdAt: T1,
  })
  first = addQuestionContext(first, { id: 'c-1', reason: 'Глава 3, после эксперимента', createdAt: T1 })
  first = addQuestionContext(first, { id: 'c-2', reason: 'Needed again for RAG work ', createdAt: T2 })
  const second = createQuestion({
    id: 'q-2',
    versionId: 'v-1',
    text: { originalText: 'What is RRF?', originalLanguage: 'en' },
    createdAt: T2,
  })
  return [first, second]
}

function storedWith(questions: unknown, schemaVersion: unknown = 1): string {
  return JSON.stringify({ schemaVersion, questions })
}

function validRecord(): Record<string, unknown> {
  return {
    id: 'q-1',
    versions: [{ id: 'v-1', text: { originalText: 'Question', originalLanguage: 'en' }, createdAt: T0 }],
    contexts: [],
  }
}

describe('round trips', () => {
  it('serializes an empty collection and restores it', () => {
    const json = serializeQuestions([])
    expect(JSON.parse(json)).toEqual({ schemaVersion: 1, questions: [] })
    expect(restore(json)).toEqual([])
  })

  it('restores a populated collection equal to the original', () => {
    const questions = sampleQuestions()
    const restored = restore(serializeQuestions(questions))

    expect(restored).toEqual(questions)
    expect(serializeQuestions(restored)).toBe(serializeQuestions(questions))
  })

  it('writes optional text fields only when present', () => {
    const stored = JSON.parse(serializeQuestions(sampleQuestions())) as {
      questions: { versions: { text: Record<string, string> }[] }[]
    }
    expect(Object.keys(stored.questions[0]?.versions[0]?.text ?? {})).toEqual([
      'originalText',
      'originalLanguage',
      'correctedText',
      'englishTranslation',
    ])
    expect(Object.keys(stored.questions[1]?.versions[0]?.text ?? {})).toEqual([
      'originalText',
      'originalLanguage',
    ])
  })

  it('preserves multilingual text verbatim without normalization', () => {
    const texts = [
      ['ru', '  Что такое\tэмбеддинг?  '],
      ['ja', '埋め込みとは何ですか？'],
      ['ar', 'ما هو التضمين؟'],
      ['de', 'Warum ist é nicht é?'],
      ['en', 'Emoji 🐕‍🦺 and line\r\nbreaks'],
    ] as const
    const questions = texts.map(([language, originalText], index) =>
      createQuestion({
        id: `q-${index}`,
        versionId: 'v-1',
        text: { originalText, originalLanguage: language, englishTranslation: `${originalText} (en)` },
        createdAt: T0,
      }),
    )
    const restored = restore(serializeQuestions(questions))

    restored.forEach((question, index) => {
      const text = getOriginalVersion(question).text
      expect(text.originalText).toBe(texts[index]?.[1])
      expect(text.englishTranslation).toBe(`${texts[index]?.[1]} (en)`)
    })
  })

  it('preserves revision order, timestamps and context history', () => {
    const [restored] = restore(serializeQuestions(sampleQuestions()))
    if (restored === undefined) throw new Error('missing question')

    expect(restored.versions.map((version) => [version.id, version.createdAt])).toEqual([
      ['v-1', T0],
      ['v-2', T1],
    ])
    expect(getOriginalVersion(restored).text.originalText).toBe('  почему эмбединги дрейфуют \n')
    expect(getCurrentVersion(restored).text.originalText).toBe('Почему дрейфуют векторы BM25 и MiniLM?')
    expect(restored.contexts).toEqual([
      { id: 'c-1', reason: 'Глава 3, после эксперимента', createdAt: T1 },
      { id: 'c-2', reason: 'Needed again for RAG work ', createdAt: T2 },
    ])
  })

  it('preserves the order of questions in the collection', () => {
    expect(restore(serializeQuestions(sampleQuestions())).map((question) => question.id)).toEqual([
      'q-1',
      'q-2',
    ])
  })
})

describe('immutability after restoration', () => {
  it('returns frozen collection, questions, versions, texts and contexts', () => {
    const restored = restore(serializeQuestions(sampleQuestions()))

    expect(Object.isFrozen(restored)).toBe(true)
    for (const question of restored) {
      expect(Object.isFrozen(question)).toBe(true)
      expect(Object.isFrozen(question.versions)).toBe(true)
      expect(Object.isFrozen(question.contexts)).toBe(true)
      for (const version of question.versions) {
        expect(Object.isFrozen(version)).toBe(true)
        expect(Object.isFrozen(version.text)).toBe(true)
      }
      for (const context of question.contexts) {
        expect(Object.isFrozen(context)).toBe(true)
      }
    }
  })
})

describe('malformed JSON', () => {
  it.each(['', '{', 'not json', '{"schemaVersion":1,"questions":[]', "{'schemaVersion':1}"])(
    'reports %j as malformed JSON',
    (json) => {
      expect(deserializeQuestions(json)).toMatchObject({ ok: false, error: 'malformed-json' })
    },
  )
})

describe('invalid structures', () => {
  const withRecord = (change: (record: Record<string, unknown>) => void): string => {
    const record = validRecord()
    change(record)
    return storedWith([record])
  }
  const withVersion = (change: (version: Record<string, unknown>) => void): string =>
    withRecord((record) => {
      const version = (record['versions'] as Record<string, unknown>[])[0]
      if (version !== undefined) change(version)
    })
  const withText = (change: (text: Record<string, unknown>) => void): string =>
    withVersion((version) => change(version['text'] as Record<string, unknown>))

  const cases: [string, string, string][] = [
    ['root is null', 'null', ''],
    ['root is an array', '[]', ''],
    ['root is a string', '"questions"', ''],
    ['schemaVersion is missing', JSON.stringify({ questions: [] }), 'schemaVersion'],
    ['schemaVersion is a string', storedWith([], '1'), 'schemaVersion'],
    ['schemaVersion is not an integer', storedWith([], 1.5), 'schemaVersion'],
    ['questions is missing', JSON.stringify({ schemaVersion: 1 }), 'questions'],
    ['questions is an object', storedWith({}), 'questions'],
    ['unexpected root property', JSON.stringify({ schemaVersion: 1, questions: [], extra: true }), 'extra'],
    ['record is not an object', storedWith(['q-1']), 'questions[0]'],
    ['record id is missing', withRecord((r) => delete r['id']), 'questions[0].id'],
    ['record id is a number', withRecord((r) => (r['id'] = 1)), 'questions[0].id'],
    ['record id is blank', withRecord((r) => (r['id'] = ' ')), 'questions[0]'],
    ['versions are missing', withRecord((r) => delete r['versions']), 'questions[0].versions'],
    ['versions are empty', withRecord((r) => (r['versions'] = [])), 'questions[0].versions'],
    ['contexts are missing', withRecord((r) => delete r['contexts']), 'questions[0].contexts'],
    ['unexpected record property', withRecord((r) => (r['status'] = 'active')), 'questions[0].status'],
    ['version is null', withRecord((r) => (r['versions'] = [null])), 'questions[0].versions[0]'],
    ['version text is missing', withVersion((v) => delete v['text']), 'questions[0].versions[0].text'],
    [
      'originalText is missing',
      withText((t) => delete t['originalText']),
      'questions[0].versions[0].text.originalText',
    ],
    ['originalText is blank', withText((t) => (t['originalText'] = ' \n')), 'questions[0]'],
    [
      'correctedText is null',
      withText((t) => (t['correctedText'] = null)),
      'questions[0].versions[0].text.correctedText',
    ],
    ['englishTranslation is blank', withText((t) => (t['englishTranslation'] = '')), 'questions[0]'],
    [
      'unexpected text property',
      withText((t) => (t['autoCorrected'] = 'x')),
      'questions[0].versions[0].text.autoCorrected',
    ],
    ['timestamp is not canonical', withVersion((v) => (v['createdAt'] = '2026-12-06')), 'questions[0]'],
    [
      'revision has an invalid calendar date',
      withRecord((r) =>
        (r['versions'] as unknown[]).push({
          id: 'v-2',
          text: { originalText: 'Revised', originalLanguage: 'en' },
          createdAt: '2026-02-30T10:00:00.000Z',
        }),
      ),
      'questions[0].versions[1]',
    ],
    [
      'duplicate version identifier',
      withRecord((r) =>
        (r['versions'] as unknown[]).push({
          id: 'v-1',
          text: { originalText: 'Revised', originalLanguage: 'en' },
          createdAt: T1,
        }),
      ),
      'questions[0].versions[1]',
    ],
    [
      'context reason is blank',
      withRecord((r) => (r['contexts'] = [{ id: 'c-1', reason: '  ', createdAt: T1 }])),
      'questions[0].contexts[0]',
    ],
    [
      'context reason is missing',
      withRecord((r) => (r['contexts'] = [{ id: 'c-1', createdAt: T1 }])),
      'questions[0].contexts[0].reason',
    ],
    [
      'duplicate context identifier',
      withRecord(
        (r) =>
          (r['contexts'] = [
            { id: 'c-1', reason: 'First', createdAt: T1 },
            { id: 'c-1', reason: 'Second', createdAt: T2 },
          ]),
      ),
      'questions[0].contexts[1]',
    ],
    [
      'prototype pollution key',
      storedWith([JSON.parse('{"__proto__":{"polluted":true},"id":"q-1","versions":[],"contexts":[]}')]),
      'questions[0].__proto__',
    ],
  ]

  it.each(cases)('rejects data where %s', (_name, json, path) => {
    expect(deserializeQuestions(json)).toMatchObject({ ok: false, error: 'invalid-data', path })
  })

  it('does not pollute Object.prototype', () => {
    deserializeQuestions('{"__proto__":{"polluted":true},"schemaVersion":1,"questions":[]}')
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined()
  })

  it('rejects duplicate question identifiers', () => {
    const json = storedWith([validRecord(), validRecord()])
    expect(deserializeQuestions(json)).toMatchObject({
      ok: false,
      error: 'invalid-data',
      path: 'questions[1].id',
      message: 'duplicate question identifier',
    })
  })

  it('rejects the whole collection when one record is invalid', () => {
    const broken = validRecord()
    broken['versions'] = []
    const result = deserializeQuestions(storedWith([validRecord(), broken]))
    expect(result.ok).toBe(false)
    expect('questions' in result).toBe(false)
  })
})

describe('schema versions', () => {
  it.each([0, 2, -1, 100])('reports schema version %d as unsupported', (schemaVersion) => {
    expect(deserializeQuestions(storedWith([], schemaVersion))).toEqual({
      ok: false,
      error: 'unsupported-schema-version',
      schemaVersion,
    })
  })

  it.each([
    ['additional root fields', { schemaVersion: 2, questions: [], migratedFrom: 1, settings: {} }],
    ['no questions property', { schemaVersion: 3, items: [{ id: 'q-1' }] }],
    ['only a schema version', { schemaVersion: 0 }],
  ])('reports an unsupported schema version with %s', (_name, stored) => {
    expect(deserializeQuestions(JSON.stringify(stored))).toEqual({
      ok: false,
      error: 'unsupported-schema-version',
      schemaVersion: stored.schemaVersion,
    })
  })

  it('still checks the root shape and schema version type before the version', () => {
    expect(deserializeQuestions('[{"schemaVersion":2}]')).toMatchObject({ error: 'invalid-data', path: '' })
    expect(deserializeQuestions('{"schemaVersion":"2","extra":true}')).toMatchObject({
      error: 'invalid-data',
      path: 'schemaVersion',
    })
  })

  it.each([
    ['root', { schemaVersion: 1, questions: [], migratedFrom: 1 }, 'migratedFrom'],
    ['record', { schemaVersion: 1, questions: [{ ...validRecord(), status: 'active' }] }, 'questions[0].status'],
  ])('keeps rejecting unexpected %s fields in schema version 1', (_name, stored, path) => {
    expect(deserializeQuestions(JSON.stringify(stored))).toMatchObject({
      ok: false,
      error: 'invalid-data',
      path,
    })
  })

  it('does not validate questions of an unsupported schema version', () => {
    expect(deserializeQuestions(storedWith('a future shape', 2))).toMatchObject({
      error: 'unsupported-schema-version',
    })
  })
})
