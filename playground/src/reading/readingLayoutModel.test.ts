import { describe, expect, it } from 'vitest'
import {
  computeContinuousPageGap,
  computeContinuousWindow,
  formatSpreadRange,
  resolveEffectiveScale,
  sameDimensions,
  spreadPages,
  stepPage,
} from './readingLayoutModel.ts'

describe('resolveEffectiveScale', () => {
  const page = { width: 600, height: 800 }
  const stage = { width: 1220, height: 800 }

  it('returns customScale in custom mode', () => {
    expect(resolveEffectiveScale('custom', 1.25, page, stage, 'single')).toBe(1.25)
  })

  it('fits width for single page', () => {
    expect(resolveEffectiveScale('fit-width', 1, page, { width: 900, height: 700 }, 'single')).toBeCloseTo(1.5)
  })

  it('fits width for two-page spread accounting for gap', () => {
    expect(resolveEffectiveScale('fit-width', 1, page, stage, 'two-page', 20)).toBeCloseTo(1)
  })

  it('fits page using the smaller of width and height ratios', () => {
    expect(resolveEffectiveScale('fit-page', 1, page, { width: 1200, height: 600 }, 'single')).toBeCloseTo(0.75)
  })

  it('falls back to customScale when metrics or stage size are missing', () => {
    expect(resolveEffectiveScale('fit-width', 1.1, null, stage, 'single')).toBe(1.1)
    expect(resolveEffectiveScale('fit-page', 1.1, page, null, 'single')).toBe(1.1)
  })
})

describe('spreadPages, formatSpreadRange, and stepPage', () => {
  it('returns single page in single mode', () => {
    expect(spreadPages(2, 5, 'single')).toEqual([2])
  })

  it('pairs odd-even pages in two-page mode and handles trailing odd page', () => {
    expect(spreadPages(1, 5, 'two-page')).toEqual([1, 2])
    expect(spreadPages(2, 5, 'two-page')).toEqual([1, 2])
    expect(spreadPages(4, 5, 'two-page')).toEqual([3, 4])
    expect(spreadPages(5, 5, 'two-page')).toEqual([5])
  })

  it('formats spread range for two-page mode', () => {
    expect(formatSpreadRange(1, 5)).toBe('1–2')
    expect(formatSpreadRange(4, 5)).toBe('3–4')
    expect(formatSpreadRange(5, 5)).toBe('5')
  })

  it('steps by complete spreads in two-page mode and by 1 in single mode', () => {
    expect(stepPage(1, 5, 1, 'two-page')).toBe(3)
    expect(stepPage(2, 5, 1, 'two-page')).toBe(3)
    expect(stepPage(4, 5, -1, 'two-page')).toBe(1)
    expect(stepPage(5, 5, -1, 'two-page')).toBe(3)
    expect(stepPage(1, 5, 1, 'single')).toBe(2)
  })
})

describe('computeContinuousWindow', () => {
  it('limits mounted pages to a small window around the anchor', () => {
    expect(computeContinuousWindow(1, 1000, 2)).toEqual({ start: 1, end: 3 })
    expect(computeContinuousWindow(50, 1000, 2)).toEqual({ start: 48, end: 52 })
    expect(computeContinuousWindow(1000, 1000, 2)).toEqual({ start: 998, end: 1000 })
  })
})

describe('computeContinuousPageGap', () => {
  it('uses the default minimum gap outside Fit page mode', () => {
    expect(computeContinuousPageGap('fit-width', 700, 760)).toBe(20)
    expect(computeContinuousPageGap('custom', 300, 760)).toBe(20)
  })

  it('scales gap with surplus viewport height in Fit page mode for portrait and landscape pages', () => {
    // Tall portrait page: 60px surplus -> half is 30px + 40px clearance = 70px
    expect(computeContinuousPageGap('fit-page', 700, 760)).toBe(70)
    // Short landscape page: 460px surplus -> half is 230px + 40px clearance = 270px
    expect(computeContinuousPageGap('fit-page', 300, 760)).toBe(270)
  })

  it('falls back to minGap for invalid or non-positive dimensions', () => {
    expect(computeContinuousPageGap('fit-page', 0, 760)).toBe(20)
    expect(computeContinuousPageGap('fit-page', 700, 0)).toBe(20)
  })
})

describe('sameDimensions', () => {
  it('treats distinct objects with equal width and height as identical', () => {
    expect(sameDimensions({ width: 612, height: 792 }, { width: 612, height: 792 })).toBe(true)
    expect(sameDimensions(null, null)).toBe(true)
  })

  it('detects dimension or nullness differences', () => {
    expect(sameDimensions({ width: 612, height: 792 }, { width: 613, height: 792 })).toBe(false)
    expect(sameDimensions({ width: 612, height: 792 }, null)).toBe(false)
  })
})

describe('fit scaling stability', () => {
  it('computes exact scale independent of rounded percentage display', () => {
    const page = { width: 612, height: 792 }
    const stage = { width: 1240, height: 790 }
    const s1 = resolveEffectiveScale('fit-page', 1, page, stage, 'two-page', 20)
    const s2 = resolveEffectiveScale('fit-page', 1, page, stage, 'two-page', 20)
    expect(s1).toBe(s2)
    expect(s1).toBeGreaterThan(0.99)
    expect(s1).toBeLessThan(1)
  })
})
