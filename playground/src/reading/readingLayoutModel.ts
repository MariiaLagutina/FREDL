// Pure logic for Reading workspace modes, scaling, spread ranges and
// windowed continuous-scroll row ranges. Independent of React and PDF.js.

import { clampPage, DEFAULT_ZOOM } from './pdfViewerModel.ts'

export type ReadingMode = 'single' | 'two-page'

export type ZoomMode = 'custom' | 'fit-width' | 'fit-page'

export interface PageMetrics {
  readonly width: number
  readonly height: number
}

export interface StageSize {
  readonly width: number
  readonly height: number
}

const MIN_FIT_SCALE = 0.25
const MAX_FIT_SCALE = 3
const DEFAULT_TWO_PAGE_GAP = 20

function clampFitScale(scale: number): number {
  if (!Number.isFinite(scale) || scale <= 0) {
    return DEFAULT_ZOOM
  }
  return Math.min(Math.max(scale, MIN_FIT_SCALE), MAX_FIT_SCALE)
}

/**
 * Computes the effective PDF scale factor for custom, fit-width or fit-page
 * scaling, accounting for single-page vs two-page spread layouts.
 */
export function resolveEffectiveScale(
  zoomMode: ZoomMode,
  customScale: number,
  pageMetrics: PageMetrics | null,
  stageSize: StageSize | null,
  readingMode: ReadingMode,
  twoPageGap = DEFAULT_TWO_PAGE_GAP,
): number {
  if (zoomMode === 'custom' || pageMetrics === null || stageSize === null) {
    return customScale
  }
  if (pageMetrics.width <= 0 || pageMetrics.height <= 0 || stageSize.width <= 0 || stageSize.height <= 0) {
    return customScale
  }

  const columns = readingMode === 'two-page' ? 2 : 1
  const gap = readingMode === 'two-page' ? twoPageGap : 0
  const availableWidth = Math.max(1, stageSize.width - gap)
  const widthScale = availableWidth / (pageMetrics.width * columns)

  if (zoomMode === 'fit-width') {
    return clampFitScale(widthScale)
  }

  const heightScale = stageSize.height / pageMetrics.height
  return clampFitScale(Math.min(widthScale, heightScale))
}

/**
 * Returns the 1-based physical page numbers for a single page or odd–even
 * two-page spread (1–2, 3–4, …).
 */
export function spreadPages(
  pageNumber: number,
  pageCount: number,
  mode: ReadingMode,
): readonly number[] {
  if (pageCount < 1) {
    return []
  }
  const clamped = clampPage(pageNumber, pageCount)
  if (mode === 'single') {
    return [clamped]
  }
  const left = clamped % 2 === 1 ? clamped : clamped - 1
  return left + 1 <= pageCount ? [left, left + 1] : [left]
}

/** Formats the active spread page range for display in two-page mode. */
export function formatSpreadRange(pageNumber: number, pageCount: number): string {
  const pages = spreadPages(pageNumber, pageCount, 'two-page')
  if (pages.length === 2) {
    return `${pages[0]}–${pages[1]}`
  }
  return pages.length === 1 ? String(pages[0]) : '—'
}

/** Moves forward or backward by 1 page (single) or 1 spread (two-page). */
export function stepPage(
  pageNumber: number,
  pageCount: number,
  direction: -1 | 1,
  mode: ReadingMode,
): number {
  if (pageCount < 1) {
    return 1
  }
  if (mode === 'single') {
    return clampPage(pageNumber + direction, pageCount)
  }
  const currentSpread = spreadPages(pageNumber, pageCount, 'two-page')
  const left = currentSpread[0] ?? 1
  return clampPage(left + direction * 2, pageCount)
}

export interface PageWindow {
  readonly start: number
  readonly end: number
}

const DEFAULT_CONTINUOUS_GAP = 20
// Accounts for stage padding/reserve (56/2 = 28px) plus a 12px buffer so
// adjacent pages stay below the viewport bottom when centred in Fit page mode.
const ADJACENT_PAGE_CLEARANCE = 40

/**
 * Computes the vertical gap between pages in Single page continuous mode.
 * In Fit page mode, the gap scales with the available viewport height and
 * rendered page height so adjacent page fragments are never visible when the
 * active page is centred.
 */
export function computeContinuousPageGap(
  zoomMode: ZoomMode,
  renderedPageHeight: number,
  viewportHeight: number,
  minGap = DEFAULT_CONTINUOUS_GAP,
): number {
  if (
    zoomMode !== 'fit-page' ||
    !Number.isFinite(renderedPageHeight) ||
    !Number.isFinite(viewportHeight) ||
    renderedPageHeight <= 0 ||
    viewportHeight <= 0
  ) {
    return minGap
  }
  const halfSurplus = Math.max(0, (viewportHeight - renderedPageHeight) / 2)
  return Math.max(minGap, Math.ceil(halfSurplus) + ADJACENT_PAGE_CLEARANCE)
}

/**
 * Returns true when two dimension objects have identical width and height,
 * preventing redundant state updates in ResizeObserver and PDF load callbacks.
 */
export function sameDimensions(
  a: { readonly width: number; readonly height: number } | null,
  b: { readonly width: number; readonly height: number } | null,
): boolean {
  if (a === b) {
    return true
  }
  if (a === null || b === null) {
    return false
  }
  return a.width === b.width && a.height === b.height
}

/**
 * Returns the inclusive 1-based range of pages to mount in single-page
 * continuous scroll so only a small window around the viewport is rendered.
 */
export function computeContinuousWindow(
  anchorPage: number,
  pageCount: number,
  overscan = 2,
): PageWindow {
  if (pageCount < 1) {
    return { start: 1, end: 0 }
  }
  const safeOverscan = Math.max(0, Math.trunc(overscan))
  const anchor = clampPage(anchorPage, pageCount)
  return {
    start: Math.max(1, anchor - safeOverscan),
    end: Math.min(pageCount, anchor + safeOverscan),
  }
}
