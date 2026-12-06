import { describe, expect, it } from 'vitest'
import {
  addQuestionContext,
  createQuestion,
  getCurrentVersion,
  getDisplayText,
  getOriginalVersion,
  LearningMemoryValidationError,
  reviseQuestion,
  type CapturedText,
  type Question,
} from './question.ts'

const T0 = '2026-12-06T10:00:00.000Z'
const T1 = '2026-12-06T11:00:00.000Z'
const T2 = '2026-12-06T12:00:00.000Z'

function newQuestion(text: CapturedText = { originalText: 'Why do embeddings drift?', originalLanguage: 'en' }): Question {
  return createQuestion({ id: 'q-1', versionId: 'v-1', text, createdAt: T0 })
}

describe('createQuestion', () => {
  it('stores the original text verbatim, including spacing and punctuation', () => {
    const originalText = '  почему  BM25 лучше\tна коротких запросах?? \n'
    const question = newQuestion({ originalText, originalLanguage: 'ru' })

    expect(getOriginalVersion(question).text.originalText).toBe(originalText)
    expect(question.versions).toHaveLength(1)
    expect(question.versions[0]).toEqual({
      id: 'v-1',
      text: { originalText, originalLanguage: 'ru' },
      createdAt: T0,
    })
  })

  it('starts with an empty context history', () => {
    expect(newQuestion().contexts).toEqual([])
  })

  it('omits optional text fields that were not supplied', () => {
    const { text } = getOriginalVersion(newQuestion())
    expect('correctedText' in text).toBe(false)
    expect('englishTranslation' in text).toBe(false)
  })

  it('keeps supplied corrected text and English translation unchanged', () => {
    const text: CapturedText = {
      originalText: 'почему эмбединги дрейфуют',
      originalLanguage: 'ru',
      correctedText: 'Почему эмбеддинги дрейфуют?',
      englishTranslation: 'Why do embeddings drift?',
    }
    expect(getOriginalVersion(newQuestion(text)).text).toEqual(text)
  })

  it('is not affected by later changes to the caller-supplied text object', () => {
    const text = { originalText: 'Original wording', originalLanguage: 'en' }
    const question = newQuestion(text)
    text.originalText = 'Changed by caller'
    expect(getOriginalVersion(question).text.originalText).toBe('Original wording')
  })
})

describe('reviseQuestion', () => {
  it('appends revisions in order and keeps the original first', () => {
    const question = reviseQuestion(
      reviseQuestion(newQuestion(), {
        versionId: 'v-2',
        text: { originalText: 'Second wording', originalLanguage: 'en' },
        createdAt: T1,
      }),
      { versionId: 'v-3', text: { originalText: 'Third wording', originalLanguage: 'en' }, createdAt: T2 },
    )

    expect(question.versions.map((version) => version.id)).toEqual(['v-1', 'v-2', 'v-3'])
    expect(getOriginalVersion(question).text.originalText).toBe('Why do embeddings drift?')
    expect(getCurrentVersion(question).text.originalText).toBe('Third wording')
  })

  it('does not modify the previous question or its versions', () => {
    const before = newQuestion()
    const snapshot: unknown = JSON.parse(JSON.stringify(before))
    const after = reviseQuestion(before, {
      versionId: 'v-2',
      text: { originalText: 'Revised', originalLanguage: 'en' },
      createdAt: T1,
    })

    expect(before).toEqual(snapshot)
    expect(after).not.toBe(before)
    expect(after.versions[0]).toBe(before.versions[0])
    expect(after.id).toBe(before.id)
  })

  it('rejects a duplicate version identifier', () => {
    expect(() =>
      reviseQuestion(newQuestion(), {
        versionId: 'v-1',
        text: { originalText: 'Revised', originalLanguage: 'en' },
        createdAt: T1,
      }),
    ).toThrow(LearningMemoryValidationError)
  })
})

describe('addQuestionContext', () => {
  it('appends user-written reasons verbatim and in order', () => {
    const reason = 'Came up while reading chapter 3 '
    const question = addQuestionContext(
      addQuestionContext(newQuestion(), { id: 'c-1', reason, createdAt: T1 }),
      { id: 'c-2', reason: 'Needed for the retrieval experiment', createdAt: T2 },
    )

    expect(question.contexts).toEqual([
      { id: 'c-1', reason, createdAt: T1 },
      { id: 'c-2', reason: 'Needed for the retrieval experiment', createdAt: T2 },
    ])
  })

  it('does not modify the previous question or its versions', () => {
    const before = newQuestion()
    const after = addQuestionContext(before, { id: 'c-1', reason: 'Because', createdAt: T1 })

    expect(before.contexts).toEqual([])
    expect(after.versions).toBe(before.versions)
  })

  it('rejects a duplicate context identifier', () => {
    const question = addQuestionContext(newQuestion(), { id: 'c-1', reason: 'First', createdAt: T1 })
    expect(() => addQuestionContext(question, { id: 'c-1', reason: 'Second', createdAt: T2 })).toThrow(
      LearningMemoryValidationError,
    )
  })
})

describe('immutability', () => {
  it('returns frozen values', () => {
    const question = addQuestionContext(newQuestion(), { id: 'c-1', reason: 'Because', createdAt: T1 })

    expect(Object.isFrozen(question)).toBe(true)
    expect(Object.isFrozen(question.versions)).toBe(true)
    expect(Object.isFrozen(question.versions[0])).toBe(true)
    expect(Object.isFrozen(question.versions[0].text)).toBe(true)
    expect(Object.isFrozen(question.contexts)).toBe(true)
    expect(Object.isFrozen(question.contexts[0])).toBe(true)
  })
})

describe('validation', () => {
  const blanks = ['', ' ', '\t\n ']

  it.each(blanks)('rejects blank original text %j', (blank) => {
    expect(() => newQuestion({ originalText: blank, originalLanguage: 'en' })).toThrow(
      LearningMemoryValidationError,
    )
  })

  it.each(blanks)('rejects blank revision text %j', (blank) => {
    expect(() =>
      reviseQuestion(newQuestion(), {
        versionId: 'v-2',
        text: { originalText: blank, originalLanguage: 'en' },
        createdAt: T1,
      }),
    ).toThrow(LearningMemoryValidationError)
  })

  it.each(blanks)('rejects blank context reason %j', (blank) => {
    expect(() => addQuestionContext(newQuestion(), { id: 'c-1', reason: blank, createdAt: T1 })).toThrow(
      LearningMemoryValidationError,
    )
  })

  it('rejects supplied but blank optional text instead of dropping it', () => {
    expect(() =>
      newQuestion({ originalText: 'Question', originalLanguage: 'en', correctedText: ' ' }),
    ).toThrow(LearningMemoryValidationError)
    expect(() =>
      newQuestion({ originalText: 'Question', originalLanguage: 'en', englishTranslation: '' }),
    ).toThrow(LearningMemoryValidationError)
  })

  it('rejects blank identifiers, language and timestamps', () => {
    const text = { originalText: 'Question', originalLanguage: 'en' }
    expect(() => createQuestion({ id: ' ', versionId: 'v-1', text, createdAt: T0 })).toThrow(
      LearningMemoryValidationError,
    )
    expect(() => createQuestion({ id: 'q-1', versionId: '', text, createdAt: T0 })).toThrow(
      LearningMemoryValidationError,
    )
    expect(() =>
      newQuestion({ originalText: 'Question', originalLanguage: ' ' }),
    ).toThrow(LearningMemoryValidationError)
    expect(() => createQuestion({ id: 'q-1', versionId: 'v-1', text, createdAt: 'not a date' })).toThrow(
      LearningMemoryValidationError,
    )
  })

  it('names the rejected field', () => {
    try {
      newQuestion({ originalText: '  ', originalLanguage: 'en' })
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(LearningMemoryValidationError)
      expect((error as LearningMemoryValidationError).field).toBe('text.originalText')
    }
  })
})

describe('timestamps', () => {
  const text = { originalText: 'Question', originalLanguage: 'en' }

  const canonical = [
    T0,
    '2024-02-29T23:59:59.999Z',
    '0000-01-01T00:00:00.000Z',
    '9999-12-31T23:59:59.999Z',
    new Date(Date.UTC(2026, 11, 6, 10, 0, 0, 0)).toISOString(),
  ]

  it.each(canonical)('accepts canonical UTC timestamp %j everywhere', (createdAt) => {
    const question = createQuestion({ id: 'q-1', versionId: 'v-1', text, createdAt })
    const revised = reviseQuestion(question, { versionId: 'v-2', text, createdAt })
    const withContext = addQuestionContext(revised, { id: 'c-1', reason: 'Because', createdAt })

    expect(getOriginalVersion(withContext).createdAt).toBe(createdAt)
    expect(getCurrentVersion(withContext).createdAt).toBe(createdAt)
    expect(withContext.contexts[0]?.createdAt).toBe(createdAt)
  })

  const nonCanonical = [
    '2026-12-06T10:00:00Z',
    '2026-12-06T10:00:00.0Z',
    '2026-12-06T10:00:00.0000Z',
    '2026-12-06T10:00:00.000+00:00',
    '2026-12-06T12:00:00.000+02:00',
    '2026-12-06T10:00:00.000',
    '2026-12-06T10:00:00.000z',
    '2026-12-06t10:00:00.000Z',
    '2026-12-06 10:00:00.000Z',
    '2026-12-06',
    '+002026-12-06T10:00:00.000Z',
    ' 2026-12-06T10:00:00.000Z',
    '2026-12-06T10:00:00.000Z ',
    'Sun, 06 Dec 2026 10:00:00 GMT',
    'December 6, 2026',
    '1796551200000',
    'not a date',
  ]

  const invalidCalendar = [
    '2026-02-29T10:00:00.000Z',
    '2026-02-30T10:00:00.000Z',
    '2026-04-31T10:00:00.000Z',
    '2026-00-10T10:00:00.000Z',
    '2026-13-01T10:00:00.000Z',
    '2026-12-00T10:00:00.000Z',
    '2026-12-32T10:00:00.000Z',
    '2026-12-06T24:00:00.000Z',
    '2026-12-06T10:60:00.000Z',
    '2026-12-06T10:00:60.000Z',
  ]

  it.each([...nonCanonical, ...invalidCalendar])('rejects timestamp %j everywhere', (createdAt) => {
    const question = newQuestion()
    const rejections = [
      () => createQuestion({ id: 'q-1', versionId: 'v-1', text, createdAt }),
      () => reviseQuestion(question, { versionId: 'v-2', text, createdAt }),
      () => addQuestionContext(question, { id: 'c-1', reason: 'Because', createdAt }),
    ]
    for (const reject of rejections) {
      expect(reject).toThrow(LearningMemoryValidationError)
    }
  })
})

describe('reviseQuestion immutability', () => {
  it('returns a frozen question, versions array, new version and captured text', () => {
    const revised = reviseQuestion(newQuestion(), {
      versionId: 'v-2',
      text: { originalText: 'Revised', originalLanguage: 'en', correctedText: 'Revised.' },
      createdAt: T1,
    })
    const newVersion = getCurrentVersion(revised)

    expect(newVersion.id).toBe('v-2')
    expect(Object.isFrozen(revised)).toBe(true)
    expect(Object.isFrozen(revised.versions)).toBe(true)
    expect(Object.isFrozen(newVersion)).toBe(true)
    expect(Object.isFrozen(newVersion.text)).toBe(true)
  })
})

describe('getCurrentVersion', () => {
  it('throws an invariant error instead of falling back when no version exists', () => {
    const broken = { id: 'q-1', versions: [], contexts: [] } as unknown as Question
    expect(() => getCurrentVersion(broken)).toThrow('Question invariant violated')
  })
})

describe('getDisplayText', () => {
  it('falls back to the original text when no corrected text was supplied', () => {
    const question = newQuestion({
      originalText: 'почему эмбединги дрейфуют',
      originalLanguage: 'ru',
      englishTranslation: 'Why do embeddings drift?',
    })
    expect(getDisplayText(question)).toBe('почему эмбединги дрейфуют')
  })

  it('uses supplied corrected text of the current version', () => {
    const question = reviseQuestion(newQuestion(), {
      versionId: 'v-2',
      text: { originalText: 'whi do they drift', originalLanguage: 'en', correctedText: 'Why do they drift?' },
      createdAt: T1,
    })
    expect(getDisplayText(question)).toBe('Why do they drift?')
  })
})
