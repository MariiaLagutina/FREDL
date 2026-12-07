import { describe, expect, it } from 'vitest'
import { selectSurface } from './surface.ts'

describe('selectSurface', () => {
  it('shows the application by default', () => {
    expect(selectSurface('')).toBe('app')
    expect(selectSurface('?design-controls')).toBe('app')
  })

  it('opens the technical PDF viewer only with its parameter', () => {
    expect(selectSurface('?pdf-viewer')).toBe('pdf-viewer')
    expect(selectSurface('?design-controls&pdf-viewer')).toBe('pdf-viewer')
    expect(selectSurface('?pdf-viewer=1')).toBe('pdf-viewer')
  })
})
