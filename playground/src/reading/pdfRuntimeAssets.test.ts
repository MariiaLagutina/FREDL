import { describe, expect, it } from 'vitest'
import { PDF_RUNTIME_ASSET_GROUPS, pdfRuntimeAssetSource, pdfRuntimeAssetUrls } from './pdfRuntimeAssets.ts'

describe('pdfRuntimeAssetUrls', () => {
  it('points every asset option at a local directory below the root base path', () => {
    expect(pdfRuntimeAssetUrls('/', 'http://127.0.0.1:4173/?pdf-viewer')).toEqual({
      cMapUrl: 'http://127.0.0.1:4173/pdfjs/cmaps/',
      standardFontDataUrl: 'http://127.0.0.1:4173/pdfjs/standard_fonts/',
      wasmUrl: 'http://127.0.0.1:4173/pdfjs/wasm/',
      iccUrl: 'http://127.0.0.1:4173/pdfjs/iccs/',
    })
  })

  it('keeps the GitHub Pages base path, with or without a trailing slash', () => {
    for (const base of ['/FREDL/', '/FREDL']) {
      const urls = pdfRuntimeAssetUrls(base, 'https://example.test/FREDL/?pdf-viewer')
      expect(urls.cMapUrl).toBe('https://example.test/FREDL/pdfjs/cmaps/')
      expect(urls.wasmUrl).toBe('https://example.test/FREDL/pdfjs/wasm/')
    }
  })

  it('stays on the page origin', () => {
    const origin = 'http://127.0.0.1:5173'
    for (const url of Object.values(pdfRuntimeAssetUrls('/', `${origin}/`))) {
      expect(new URL(url).origin).toBe(origin)
      expect(url.endsWith('/')).toBe(true)
    }
  })
})

describe('pdfRuntimeAssetSource', () => {
  it('accepts listed assets', () => {
    expect(pdfRuntimeAssetSource('cmaps/UniGB-UCS2-H.bcmap')).toEqual({
      directory: 'cmaps',
      fileName: 'UniGB-UCS2-H.bcmap',
    })
    expect(pdfRuntimeAssetSource('standard_fonts/FoxitSymbol.pfb')).not.toBeNull()
    expect(pdfRuntimeAssetSource('wasm/jbig2.wasm')).not.toBeNull()
    expect(pdfRuntimeAssetSource('iccs/CGATS001Compat-v2-micro.icc')).not.toBeNull()
  })

  it('refuses files that are not served', () => {
    for (const path of [
      'wasm/quickjs-eval.wasm',
      'wasm/openjpeg_nowasm_fallback.js',
      'standard_fonts/LiberationSans-Regular.ttf',
      'standard_fonts/FoxitSerif.pfb',
      'cmaps/LICENSE',
      'build/pdf.worker.mjs',
      'package.json',
    ]) {
      expect(pdfRuntimeAssetSource(path)).toBeNull()
    }
  })

  it('refuses path traversal and nested paths', () => {
    for (const path of ['../package.json', 'cmaps/../../package.json', 'cmaps/sub/x.bcmap', 'cmaps/', 'cmaps/.bcmap', '']) {
      expect(pdfRuntimeAssetSource(path)).toBeNull()
    }
  })

  it('records a reason and a licence for every asset group', () => {
    for (const group of PDF_RUNTIME_ASSET_GROUPS) {
      expect(group.reason).not.toBe('')
      expect(group.licenses.length).toBeGreaterThan(0)
    }
  })
})
