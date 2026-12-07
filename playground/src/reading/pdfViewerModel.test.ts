import { describe, expect, it } from 'vitest'
import {
  canZoomIn,
  canZoomOut,
  clampPage,
  classifyPdfLoadError,
  DEFAULT_ZOOM,
  formatFileSize,
  formatZoom,
  looksLikePdfFile,
  parsePageInput,
  pdfLoadFailure,
  ZOOM_LEVELS,
  zoomIn,
  zoomOut,
} from './pdfViewerModel.ts'

function namedError(name: string, message: string): Error {
  const error = new Error(message)
  error.name = name
  return error
}

describe('clampPage', () => {
  it('keeps pages inside the document', () => {
    expect(clampPage(0, 10)).toBe(1)
    expect(clampPage(-3, 10)).toBe(1)
    expect(clampPage(11, 10)).toBe(10)
    expect(clampPage(4, 10)).toBe(4)
  })

  it('drops fractions and rejects non-finite values', () => {
    expect(clampPage(2.9, 10)).toBe(2)
    expect(clampPage(Number.NaN, 10)).toBe(1)
    expect(clampPage(Number.POSITIVE_INFINITY, 10)).toBe(1)
  })

  it('returns page 1 while the page count is unknown or zero', () => {
    expect(clampPage(5, 0)).toBe(1)
  })
})

describe('parsePageInput', () => {
  it('accepts whole page numbers inside the document, with surrounding spaces', () => {
    expect(parsePageInput('1', 12)).toEqual({ status: 'valid', pageNumber: 1 })
    expect(parsePageInput(' 12 ', 12)).toEqual({ status: 'valid', pageNumber: 12 })
  })

  it('rejects numbers outside the document instead of clamping them', () => {
    expect(parsePageInput('0', 12)).toEqual({ status: 'invalid', message: 'This document has pages 1 to 12.' })
    expect(parsePageInput('13', 12)).toEqual({ status: 'invalid', message: 'This document has pages 1 to 12.' })
  })

  it('rejects text that is not a whole number', () => {
    for (const input of ['', 'abc', '2.5', '-1', '1e2', 'iv']) {
      expect(parsePageInput(input, 12)).toEqual({ status: 'invalid', message: 'Enter a page number from 1 to 12.' })
    }
  })
})

describe('zoom', () => {
  it('steps through the zoom levels in order', () => {
    expect(zoomIn(DEFAULT_ZOOM)).toBe(1.1)
    expect(zoomOut(DEFAULT_ZOOM)).toBe(0.9)
    expect(zoomIn(0.5)).toBe(0.67)
  })

  it('stops at the smallest and largest level', () => {
    const smallest = ZOOM_LEVELS[0]
    const largest = ZOOM_LEVELS[ZOOM_LEVELS.length - 1]!
    expect(zoomOut(smallest)).toBe(smallest)
    expect(zoomIn(largest)).toBe(largest)
    expect(canZoomOut(smallest)).toBe(false)
    expect(canZoomIn(largest)).toBe(false)
    expect(canZoomIn(smallest)).toBe(true)
  })

  it('moves to the nearest level from a value between levels', () => {
    expect(zoomIn(1.05)).toBe(1.1)
    expect(zoomOut(1.05)).toBe(1)
  })

  it('formats zoom as a whole percentage', () => {
    expect(formatZoom(1)).toBe('100%')
    expect(formatZoom(0.67)).toBe('67%')
    expect(formatZoom(2.5)).toBe('250%')
  })
})

describe('classifyPdfLoadError', () => {
  it('reports invalid and damaged files', () => {
    const failure = classifyPdfLoadError(namedError('InvalidPDFException', 'Invalid PDF structure.'))
    expect(failure.kind).toBe('invalid')
    expect(failure.detail).toBe('Invalid PDF structure.')
    expect(classifyPdfLoadError(namedError('FormatError', 'Bad xref')).kind).toBe('invalid')
  })

  it('reports password-protected files', () => {
    expect(classifyPdfLoadError(namedError('PasswordException', 'No password given')).kind).toBe('password')
  })

  it('does not guess the cause of other errors', () => {
    expect(classifyPdfLoadError(new Error('Worker was terminated'))).toEqual({
      kind: 'unknown',
      message: 'This PDF could not be opened because of an unexpected error.',
      detail: 'Worker was terminated',
    })
    expect(classifyPdfLoadError('plain string').detail).toBe('plain string')
  })

  it('gives every failure kind a user-facing message', () => {
    for (const kind of ['not-pdf', 'invalid', 'password', 'unknown'] as const) {
      expect(pdfLoadFailure(kind).message).not.toBe('')
    }
  })
})

describe('looksLikePdfFile', () => {
  it('accepts a PDF type or a .pdf name', () => {
    expect(looksLikePdfFile({ name: 'paper.pdf', type: 'application/pdf' })).toBe(true)
    expect(looksLikePdfFile({ name: 'PAPER.PDF', type: 'application/octet-stream' })).toBe(true)
    expect(looksLikePdfFile({ name: 'paper', type: 'application/pdf' })).toBe(true)
  })

  it('leaves files with no reported type to PDF.js', () => {
    expect(looksLikePdfFile({ name: 'download', type: '' })).toBe(true)
  })

  it('refuses files that both hints identify as something else', () => {
    expect(looksLikePdfFile({ name: 'notes.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })).toBe(false)
    expect(looksLikePdfFile({ name: 'figure.png', type: 'image/png' })).toBe(false)
  })
})

describe('formatFileSize', () => {
  it('uses binary units', () => {
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(2048)).toBe('2.0 KB')
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 MB')
  })
})
