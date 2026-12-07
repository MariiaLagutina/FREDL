// Pure logic of the PDF viewer: page navigation, zoom steps and the
// classification of document loading failures. It has no dependency on
// React, PDF.js or the DOM, so it can be tested in isolation.
//
// Page numbers here are physical page numbers: 1 is the first page object in
// the file. They are not the printed page labels a book or article may show.

/** Zoom factors offered by the viewer; 1 is the size defined in the PDF. */
export const ZOOM_LEVELS = [0.5, 0.67, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3] as const

export const DEFAULT_ZOOM = 1

/** Keeps a page number inside 1..pageCount. */
export function clampPage(pageNumber: number, pageCount: number): number {
  if (pageCount < 1) {
    return 1
  }
  if (!Number.isFinite(pageNumber)) {
    return 1
  }
  return Math.min(Math.max(Math.trunc(pageNumber), 1), pageCount)
}

export type PageInputResult =
  | { readonly status: 'valid'; readonly pageNumber: number }
  | { readonly status: 'invalid'; readonly message: string }

/**
 * Parses a page number the user typed. Only whole numbers between 1 and the
 * page count are accepted; nothing is silently clamped, so the user sees why
 * an entry did not move the viewer.
 */
export function parsePageInput(input: string, pageCount: number): PageInputResult {
  const trimmed = input.trim()
  if (!/^\d+$/.test(trimmed)) {
    return { status: 'invalid', message: `Enter a page number from 1 to ${pageCount}.` }
  }
  const pageNumber = Number(trimmed)
  if (pageNumber < 1 || pageNumber > pageCount) {
    return { status: 'invalid', message: `This document has pages 1 to ${pageCount}.` }
  }
  return { status: 'valid', pageNumber }
}

/** Next larger zoom level, or the current one at the maximum. */
export function zoomIn(scale: number): number {
  return ZOOM_LEVELS.find((level) => level > scale + 1e-9) ?? scale
}

/** Next smaller zoom level, or the current one at the minimum. */
export function zoomOut(scale: number): number {
  return [...ZOOM_LEVELS].reverse().find((level) => level < scale - 1e-9) ?? scale
}

export function canZoomIn(scale: number): boolean {
  return zoomIn(scale) !== scale
}

export function canZoomOut(scale: number): boolean {
  return zoomOut(scale) !== scale
}

export function formatZoom(scale: number): string {
  return `${Math.round(scale * 100)}%`
}

export type PdfLoadFailureKind = 'not-pdf' | 'invalid' | 'password' | 'unknown'

export interface PdfLoadFailure {
  readonly kind: PdfLoadFailureKind
  /** A plain explanation for the user. */
  readonly message: string
  /** The technical detail reported by PDF.js, for diagnosis. */
  readonly detail: string
}

const FAILURE_MESSAGES: Readonly<Record<PdfLoadFailureKind, string>> = {
  'not-pdf': 'This file is not a PDF. Choose a file with the .pdf extension.',
  invalid: 'This PDF could not be opened. The file is damaged, incomplete or not a valid PDF.',
  password: 'This PDF is protected by a password. Password-protected documents are not supported yet.',
  unknown: 'This PDF could not be opened because of an unexpected error.',
}

export function pdfLoadFailure(kind: PdfLoadFailureKind, detail = ''): PdfLoadFailure {
  return { kind, message: FAILURE_MESSAGES[kind], detail }
}

/**
 * Classifies an error raised while PDF.js loads a document. PDF.js marks its
 * exceptions by name; anything unrecognised is reported as unexpected rather
 * than guessed.
 */
export function classifyPdfLoadError(error: unknown): PdfLoadFailure {
  const name = error instanceof Error ? error.name : ''
  const detail = error instanceof Error ? error.message : String(error)
  switch (name) {
    case 'InvalidPDFException':
    case 'FormatError':
      return pdfLoadFailure('invalid', detail)
    case 'PasswordException':
      return pdfLoadFailure('password', detail)
    default:
      return pdfLoadFailure('unknown', detail)
  }
}

/**
 * A quick check on the chosen file before PDF.js reads it. The browser's
 * file type and the name are hints only; PDF.js still validates the content.
 * A file is refused only when both hints say it is something else, so a PDF
 * without an extension or a browser-reported type can still be opened.
 */
export function looksLikePdfFile(file: { readonly name: string; readonly type: string }): boolean {
  return file.type === 'application/pdf' || file.type === '' || file.name.toLowerCase().endsWith('.pdf')
}

/** File size for display, in binary units. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
