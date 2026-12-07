// Checks the asset plugin against the pdfjs-dist package that is actually
// installed, so a dependency update that moves or renames a listed file, or
// installs a second PDF.js, fails here instead of in the browser. Regression
// tests run the same checks against incomplete, altered or conflicting copies
// of the package, made of empty files in a temporary directory, and against
// altered copies of the inventory.

import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { PDF_RUNTIME_ASSET_GROUPS } from '../src/reading/pdfRuntimeAssets.ts'
import { PDFJS_DIST_INVENTORY, type PdfjsDirectoryInventory, type PdfjsDistInventory } from './pdfjsDistInventory.ts'
import {
  inventoryProblems,
  listPdfRuntimeFiles,
  locatePdfjsDist,
  matchPdfRuntimeRequest,
  PDFJS_WORKER_FILE,
} from './pdfjsRuntimeAssets.ts'

const projectRoot = fileURLToPath(new URL('..', import.meta.url))
const { directory: installedPdfjsDist, version: installedVersion } = locatePdfjsDist(projectRoot)

const temporaryDirectories: string[] = []

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    rmSync(directory, { recursive: true, force: true })
  }
})

function temporaryDirectory(): string {
  const directory = mkdtempSync(path.join(tmpdir(), 'fredl-pdfjs-test-'))
  temporaryDirectories.push(directory)
  return directory
}

function writeTestFile(filePath: string, content = '') {
  mkdirSync(path.dirname(filePath), { recursive: true })
  writeFileSync(filePath, content)
}

/** An empty-file copy of the installed package's licence, worker and asset directories. */
function copyOfInstalledPackage(): string {
  const copy = temporaryDirectory()
  writeTestFile(path.join(copy, 'LICENSE'))
  writeTestFile(path.join(copy, PDFJS_WORKER_FILE))
  for (const group of PDF_RUNTIME_ASSET_GROUPS) {
    for (const fileName of readdirSync(path.join(installedPdfjsDist, group.directory))) {
      writeTestFile(path.join(copy, group.directory, fileName))
    }
  }
  return copy
}

function servedPaths(pdfjsDirectory: string): string[] {
  return listPdfRuntimeFiles(pdfjsDirectory, installedVersion).map((file) => file.servedPath)
}

/** Expects the check of a package copy to fail and to name every given problem. */
function expectProblems(pdfjsDirectory: string, problems: string[]) {
  let message = ''
  try {
    listPdfRuntimeFiles(pdfjsDirectory, installedVersion)
  } catch (error) {
    message = (error as Error).message
  }
  expect(message).toContain('do not match the inventory of pdfjs-dist 6.5.438')
  for (const problem of problems) {
    expect(message).toContain(problem)
  }
}

/** A copy of the inventory with one directory changed. */
function inventoryWith(
  directory: string,
  change: (listed: PdfjsDirectoryInventory) => PdfjsDirectoryInventory,
): PdfjsDistInventory {
  const listed = PDFJS_DIST_INVENTORY.directories[directory]
  if (listed === undefined) {
    throw new Error(`No inventory for ${directory}`)
  }
  return {
    ...PDFJS_DIST_INVENTORY,
    directories: { ...PDFJS_DIST_INVENTORY.directories, [directory]: change(listed) },
  }
}

describe('locatePdfjsDist', () => {
  it('finds the single pdfjs-dist at the exact version React-PDF requires', () => {
    const location = locatePdfjsDist(projectRoot)
    const reactPdf = JSON.parse(
      readFileSync(path.join(projectRoot, 'node_modules/react-pdf/package.json'), 'utf8'),
    ) as { dependencies: Record<string, string> }
    expect(location.version).toBe(reactPdf.dependencies['pdfjs-dist'])
    expect(existsSync(path.join(location.directory, 'build/pdf.worker.min.mjs'))).toBe(true)
  })
})

describe('listPdfRuntimeFiles', () => {
  const files = listPdfRuntimeFiles(installedPdfjsDist, installedVersion)
  const served = files.map((file) => file.servedPath)

  it('lists files that exist in the installed package', () => {
    for (const file of files) {
      expect(existsSync(file.sourcePath)).toBe(true)
    }
  })

  it('ships the PDF.js licence and the licence of every asset directory', () => {
    expect(served).toContain('licenses/pdfjs-dist/LICENSE')
    expect(served).toContain('licenses/pdfjs-dist/cmaps/LICENSE')
    expect(served).toContain('licenses/pdfjs-dist/standard_fonts/LICENSE_FOXIT')
    expect(served).toContain('licenses/pdfjs-dist/wasm/LICENSE_OPENJPEG')
    expect(served).toContain('licenses/pdfjs-dist/wasm/LICENSE_PDFJS_QCMS')
    expect(served).toContain('licenses/pdfjs-dist/iccs/LICENSE')
  })

  it('includes the decoders, the Symbol fonts and the CMaps', () => {
    expect(served).toContain('pdfjs/wasm/openjpeg.wasm')
    expect(served).toContain('pdfjs/wasm/jbig2.wasm')
    expect(served).toContain('pdfjs/wasm/qcms_bg.wasm')
    expect(served).toContain('pdfjs/standard_fonts/FoxitSymbol.pfb')
    expect(served).toContain('pdfjs/standard_fonts/FoxitDingbats.pfb')
    expect(served).toContain('pdfjs/iccs/CGATS001Compat-v2-micro.icc')
    expect(served.filter((servedPath) => servedPath.startsWith('pdfjs/cmaps/')).length).toBeGreaterThan(100)
  })

  it('excludes the scripting engine, the non-WebAssembly fallbacks and the Liberation fonts', () => {
    expect(served.some((servedPath) => servedPath.includes('quickjs'))).toBe(false)
    expect(served.some((servedPath) => servedPath.includes('nowasm'))).toBe(false)
    expect(served.some((servedPath) => servedPath.includes('Liberation'))).toBe(false)
  })
})

describe('listPdfRuntimeFiles with an incomplete package', () => {
  it('accepts a complete copy and lists the same files as the installed package', () => {
    expect(servedPaths(copyOfInstalledPackage())).toEqual(servedPaths(installedPdfjsDist))
  })

  it.each([
    'LICENSE',
    PDFJS_WORKER_FILE,
    'cmaps/LICENSE',
    'standard_fonts/FoxitSymbol.pfb',
    'standard_fonts/FoxitDingbats.pfb',
    'standard_fonts/LICENSE_FOXIT',
    'wasm/openjpeg.wasm',
    'wasm/jbig2.wasm',
    'wasm/qcms_bg.wasm',
    'wasm/LICENSE_OPENJPEG',
    'wasm/LICENSE_PDFJS_OPENJPEG',
    'wasm/LICENSE_JBIG2',
    'wasm/LICENSE_PDFJS_JBIG2',
    'wasm/LICENSE_QCMS',
    'wasm/LICENSE_PDFJS_QCMS',
    'iccs/CGATS001Compat-v2-micro.icc',
    'iccs/LICENSE',
  ])('stops when %s is missing', (missing) => {
    const copy = copyOfInstalledPackage()
    rmSync(path.join(copy, missing))
    expectProblems(copy, [`missing ${missing}`])
  })

  it('stops when a single CMap is missing', () => {
    const copy = copyOfInstalledPackage()
    rmSync(path.join(copy, 'cmaps/UniJIS-UCS2-H.bcmap'))
    expectProblems(copy, ['missing cmaps/UniJIS-UCS2-H.bcmap'])
  })

  it('stops when a directory gains a CMap that has not been reviewed', () => {
    const copy = copyOfInstalledPackage()
    writeTestFile(path.join(copy, 'cmaps/Unreviewed-H.bcmap'))
    expectProblems(copy, ['unexpected cmaps/Unreviewed-H.bcmap'])
  })

  it('stops when a whole asset directory is missing', () => {
    const copy = copyOfInstalledPackage()
    rmSync(path.join(copy, 'wasm'), { recursive: true })
    expectProblems(copy, ['missing directory wasm/'])
  })

  it.each([
    'wasm/quickjs-eval.wasm',
    'wasm/LICENSE_QUICKJS',
    'wasm/openjpeg_nowasm_fallback.js',
    'standard_fonts/LiberationSans-Regular.ttf',
    'standard_fonts/LICENSE_LIBERATION',
    'standard_fonts/FoxitSerif.pfb',
  ])('stops when the excluded file %s is missing, because the inventory no longer matches', (excluded) => {
    const copy = copyOfInstalledPackage()
    rmSync(path.join(copy, excluded))
    expectProblems(copy, [`missing ${excluded}`])
  })
})

describe('listPdfRuntimeFiles with substituted, renamed or unexpected files', () => {
  it.each([
    ['wasm/jbig2.wasm', 'wasm/extra.wasm'],
    ['standard_fonts/FoxitDingbats.pfb', 'standard_fonts/FoxitExtra.pfb'],
    ['iccs/CGATS001Compat-v2-micro.icc', 'iccs/Other.icc'],
    ['wasm/LICENSE_JBIG2', 'wasm/LICENSE_OTHER'],
    ['standard_fonts/FoxitSerif.pfb', 'standard_fonts/FoxitOther.pfb'],
  ])('stops when %s is replaced by %s, keeping the file count', (removed, added) => {
    const copy = copyOfInstalledPackage()
    rmSync(path.join(copy, removed))
    writeTestFile(path.join(copy, added))
    expectProblems(copy, [`missing ${removed}`, `unexpected ${added}`])
  })

  it.each([
    ['UniJIS-UCS2-H.bcmap', 'Unexpected-H.bcmap'],
    ['UniGB-UCS2-H.bcmap', 'UniGB-UCS2-H2.bcmap'],
    ['Adobe-Japan1-UCS2.bcmap', 'adobe-japan1-ucs2.bcmap'],
  ])('stops when the CMap %s is renamed to %s', (removed, added) => {
    const copy = copyOfInstalledPackage()
    rmSync(path.join(copy, 'cmaps', removed))
    writeTestFile(path.join(copy, 'cmaps', added))
    expectProblems(copy, [`missing cmaps/${removed}`, `unexpected cmaps/${added}`])
  })

  it.each([
    'wasm/new-decoder.wasm',
    'wasm/LICENSE_NEW_DECODER',
    'standard_fonts/FoxitNew.pfb',
    'standard_fonts/NOTICE',
    'iccs/Another-profile.icc',
    'cmaps/README',
  ])('stops when the unexpected file %s appears', (added) => {
    const copy = copyOfInstalledPackage()
    writeTestFile(path.join(copy, added))
    expectProblems(copy, [`unexpected ${added}`])
  })

  it('names every problem in one error', () => {
    const copy = copyOfInstalledPackage()
    rmSync(path.join(copy, PDFJS_WORKER_FILE))
    rmSync(path.join(copy, 'cmaps/UniJIS-UCS2-H.bcmap'))
    writeTestFile(path.join(copy, 'wasm/new-decoder.wasm'))
    expectProblems(copy, [
      `missing ${PDFJS_WORKER_FILE}`,
      'missing cmaps/UniJIS-UCS2-H.bcmap',
      'unexpected wasm/new-decoder.wasm',
    ])
  })

  it('stops when the installed version is not the one the inventory describes', () => {
    expect(() => listPdfRuntimeFiles(copyOfInstalledPackage(), '6.5.439')).toThrow(
      'pdfjs-dist 6.5.439 is installed, but the inventory describes 6.5.438',
    )
  })
})

describe('inventoryProblems', () => {
  it('finds the inventory in agreement with the asset groups', () => {
    expect(inventoryProblems()).toEqual([])
  })

  it('lists every file of the installed asset directories exactly once', () => {
    for (const [directory, listed] of Object.entries(PDFJS_DIST_INVENTORY.directories)) {
      const names = [...listed.assets, ...listed.licenses, ...listed.excluded.flatMap((group) => group.names)]
      expect(names.sort()).toEqual(readdirSync(path.join(installedPdfjsDist, directory)).sort())
    }
    expect(PDFJS_DIST_INVENTORY.directories.cmaps?.assets).toHaveLength(168)
  })

  it('records a reason for every excluded set', () => {
    for (const listed of Object.values(PDFJS_DIST_INVENTORY.directories)) {
      for (const excluded of listed.excluded) {
        expect(excluded.reason).not.toBe('')
        expect(excluded.names.length).toBeGreaterThan(0)
      }
    }
  })

  it('reports an inventory asset that the asset group would not serve', () => {
    const inventory = inventoryWith('wasm', (listed) => ({
      ...listed,
      assets: [...listed.assets, 'quickjs-eval.wasm'],
      excluded: listed.excluded.map((group) => ({
        ...group,
        names: group.names.filter((name) => name !== 'quickjs-eval.wasm'),
      })),
    }))
    expect(inventoryProblems(inventory)).toEqual([
      'asset group wasm does not serve quickjs-eval.wasm, which the inventory ships',
    ])
  })

  it('reports a file that the asset group would serve but the inventory excludes', () => {
    const inventory = inventoryWith('cmaps', (listed) => ({
      ...listed,
      assets: listed.assets.filter((name) => name !== 'UniJIS-UCS2-H.bcmap'),
      excluded: [{ names: ['UniJIS-UCS2-H.bcmap'], reason: 'test' }],
    }))
    expect(inventoryProblems(inventory)).toEqual([
      'asset group cmaps serves UniJIS-UCS2-H.bcmap, which the inventory does not ship',
    ])
  })

  it('reports different licence files, duplicate names and unknown or missing directories', () => {
    const withoutLicense = inventoryWith('wasm', (listed) => ({
      ...listed,
      licenses: listed.licenses.filter((name) => name !== 'LICENSE_QCMS'),
      excluded: [...listed.excluded, { names: ['LICENSE_QCMS'], reason: 'test' }],
    }))
    expect(inventoryProblems(withoutLicense)).toEqual([
      'inventory and asset group name different licence files for wasm/',
    ])

    const duplicated = inventoryWith('iccs', (listed) => ({
      ...listed,
      excluded: [{ names: ['LICENSE'], reason: 'test' }],
    }))
    expect(inventoryProblems(duplicated)).toEqual(['inventory lists iccs/LICENSE more than once'])

    const { iccs: _removed, ...withoutIccs } = PDFJS_DIST_INVENTORY.directories
    const unknown = {
      ...PDFJS_DIST_INVENTORY,
      directories: { ...withoutIccs, image_decoders: { assets: [], licenses: [], excluded: [] } },
    }
    expect(inventoryProblems(unknown)).toEqual([
      'inventory lists image_decoders/, which no asset group serves',
      'inventory does not list iccs/',
    ])
  })

  it('stops the build when the inventory disagrees with the asset groups', () => {
    const inventory = inventoryWith('iccs', (listed) => ({
      ...listed,
      excluded: [{ names: ['LICENSE'], reason: 'test' }],
    }))
    expect(() => listPdfRuntimeFiles(copyOfInstalledPackage(), installedVersion, inventory)).toThrow(
      'inventory lists iccs/LICENSE more than once',
    )
  })
})

describe('locatePdfjsDist with a conflicting installation', () => {
  /** A project whose react-pdf requires 6.5.438 next to the given pdfjs-dist version. */
  function fakeProject(installedVersion: string): string {
    const project = temporaryDirectory()
    writeTestFile(path.join(project, 'package.json'), '{"name":"fake","private":true}')
    writeTestFile(
      path.join(project, 'node_modules/react-pdf/package.json'),
      JSON.stringify({ name: 'react-pdf', version: '11.1.0', dependencies: { 'pdfjs-dist': '6.5.438' } }),
    )
    writeTestFile(
      path.join(project, 'node_modules/pdfjs-dist/package.json'),
      JSON.stringify({ name: 'pdfjs-dist', version: installedVersion }),
    )
    return project
  }

  it('accepts the exact required version', () => {
    expect(locatePdfjsDist(fakeProject('6.5.438')).version).toBe('6.5.438')
  })

  it('stops for any other version', () => {
    expect(() => locatePdfjsDist(fakeProject('6.5.437'))).toThrow(
      'pdfjs-dist 6.5.437 is installed, but React-PDF requires exactly 6.5.438.',
    )
  })

  it('stops when React-PDF resolves a second copy of pdfjs-dist', () => {
    const project = fakeProject('6.5.438')
    writeTestFile(
      path.join(project, 'node_modules/react-pdf/node_modules/pdfjs-dist/package.json'),
      JSON.stringify({ name: 'pdfjs-dist', version: '6.5.438' }),
    )
    expect(() => locatePdfjsDist(project)).toThrow('Two pdfjs-dist packages are installed')
  })
})

describe('matchPdfRuntimeRequest', () => {
  it('ignores requests outside the asset prefix', () => {
    expect(matchPdfRuntimeRequest('/src/main.tsx', '/')).toBeUndefined()
    expect(matchPdfRuntimeRequest('/pdfjs-other/x', '/')).toBeUndefined()
    expect(matchPdfRuntimeRequest('/pdfjs/wasm/jbig2.wasm', '/FREDL/')).toBeUndefined()
  })

  it('maps listed assets, ignoring query strings', () => {
    expect(matchPdfRuntimeRequest('/pdfjs/wasm/jbig2.wasm?v=1', '/')).toBe('pdfjs/wasm/jbig2.wasm')
    expect(matchPdfRuntimeRequest('/FREDL/pdfjs/cmaps/UniGB-UCS2-H.bcmap', '/FREDL/')).toBe(
      'pdfjs/cmaps/UniGB-UCS2-H.bcmap',
    )
  })

  it('refuses unlisted files, traversal and malformed paths below the prefix', () => {
    expect(matchPdfRuntimeRequest('/pdfjs/wasm/quickjs-eval.wasm', '/')).toBeNull()
    expect(matchPdfRuntimeRequest('/pdfjs/cmaps/%2E%2E/%2E%2E/package.json', '/')).toBeNull()
    expect(matchPdfRuntimeRequest('/pdfjs/../package.json', '/')).toBeNull()
    expect(matchPdfRuntimeRequest('/pdfjs/%E0%A4%A', '/')).toBeNull()
  })
})
