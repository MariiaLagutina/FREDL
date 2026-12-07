// Serves and bundles the PDF.js runtime assets listed in
// src/reading/pdfRuntimeAssets.ts, together with their licence notices.
//
// - Development: a middleware answers requests below "<base>pdfjs/" from the
//   installed pdfjs-dist package. Only listed files are served; every other
//   path below that prefix gets 404. The dev server's file-system allow list
//   is not widened.
// - Build: the same files are emitted into the output, and the licence files
//   of pdfjs-dist and of each asset directory are emitted below
//   "licenses/pdfjs-dist/". Vite's generated licence report covers only code
//   that passes through the bundler, so it does not cover these files or the
//   PDF.js worker, which is emitted as a separate asset.
//
// The files come from the version-specific inventory in pdfjsDistInventory.ts.
// The build and the development server stop unless each asset directory of
// the installed package holds exactly the inventory's files, the worker and
// the PDF.js licence exist, and the inventory agrees with the asset groups;
// see listPdfRuntimeFiles.
//
// The plugin also refuses to run when the pdfjs-dist package that the
// application resolves differs from the one React-PDF resolves, or when its
// version differs from the exact version React-PDF requires. A mismatch would
// load a worker or assets from a different PDF.js release than the API.

import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import type { ServerResponse } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import type { Plugin } from 'vite'
import {
  PDF_RUNTIME_ASSET_GROUPS,
  PDF_RUNTIME_ASSET_ROOT,
  PDF_RUNTIME_LICENSE_ROOT,
  pdfRuntimeAssetSource,
} from '../src/reading/pdfRuntimeAssets.ts'
import { PDFJS_DIST_INVENTORY, type PdfjsDistInventory } from './pdfjsDistInventory.ts'

export interface PdfjsDistLocation {
  /** Real path of the pdfjs-dist package directory. */
  readonly directory: string
  readonly version: string
}

export interface PdfRuntimeFile {
  /** Path below the application base path, for example "pdfjs/wasm/jbig2.wasm". */
  readonly servedPath: string
  /** Absolute path of the file in the installed pdfjs-dist package. */
  readonly sourcePath: string
}

interface PackageManifest {
  version?: string
  dependencies?: Record<string, string>
}

function readManifest(manifestPath: string): PackageManifest {
  return JSON.parse(readFileSync(manifestPath, 'utf8')) as PackageManifest
}

/**
 * Locates the pdfjs-dist package used by React-PDF and checks that the
 * application resolves the same package at the exact version React-PDF pins.
 */
export function locatePdfjsDist(projectRoot: string): PdfjsDistLocation {
  const fromProject = createRequire(path.join(projectRoot, 'package.json'))
  const reactPdfManifestPath = fromProject.resolve('react-pdf/package.json')
  const requiredVersion = readManifest(reactPdfManifestPath).dependencies?.['pdfjs-dist']

  const fromReactPdf = createRequire(reactPdfManifestPath)
  const reactPdfView = path.dirname(realpathSync(fromReactPdf.resolve('pdfjs-dist/package.json')))
  const projectView = path.dirname(realpathSync(fromProject.resolve('pdfjs-dist/package.json')))
  if (reactPdfView !== projectView) {
    throw new Error(
      `Two pdfjs-dist packages are installed (${projectView} and ${reactPdfView}). ` +
        'The PDF.js worker and assets must come from the package React-PDF uses.',
    )
  }

  const version = readManifest(path.join(projectView, 'package.json')).version
  if (version === undefined || version !== requiredVersion) {
    throw new Error(
      `pdfjs-dist ${version ?? '(unknown)'} is installed, but React-PDF requires exactly ${requiredVersion ?? '(unknown)'}.`,
    )
  }
  return { directory: projectView, version }
}

/** The PDF.js worker inside pdfjs-dist; PdfViewer.tsx makes Vite emit it. */
export const PDFJS_WORKER_FILE = 'build/pdf.worker.min.mjs'

/** Names of every file the inventory lists for one directory. */
function inventoryNames(directory: PdfjsDistInventory['directories'][string]): string[] {
  return [...directory.assets, ...directory.licenses, ...directory.excluded.flatMap((group) => group.names)]
}

/**
 * Checks that the inventory describes exactly the asset groups of
 * src/reading/pdfRuntimeAssets.ts: the same directories, the same licence
 * files, no name listed twice, and an `includes` that selects exactly the
 * inventory's assets. Returns one message per disagreement.
 */
export function inventoryProblems(inventory: PdfjsDistInventory = PDFJS_DIST_INVENTORY): string[] {
  const problems: string[] = []
  const groupDirectories = PDF_RUNTIME_ASSET_GROUPS.map((group) => group.directory)
  for (const directory of Object.keys(inventory.directories)) {
    if (!groupDirectories.includes(directory)) {
      problems.push(`inventory lists ${directory}/, which no asset group serves`)
    }
  }
  for (const group of PDF_RUNTIME_ASSET_GROUPS) {
    const listed = inventory.directories[group.directory]
    if (listed === undefined) {
      problems.push(`inventory does not list ${group.directory}/`)
      continue
    }
    const names = inventoryNames(listed)
    for (const name of new Set(names.filter((candidate, index) => names.indexOf(candidate) !== index))) {
      problems.push(`inventory lists ${group.directory}/${name} more than once`)
    }
    if ([...listed.licenses].sort().join('\n') !== [...group.licenses].sort().join('\n')) {
      problems.push(`inventory and asset group name different licence files for ${group.directory}/`)
    }
    for (const name of names) {
      if (group.includes(name) !== listed.assets.includes(name)) {
        problems.push(
          `asset group ${group.directory} ${group.includes(name) ? 'serves' : 'does not serve'} ${name}, ` +
            `which the inventory ${listed.assets.includes(name) ? 'ships' : 'does not ship'}`,
        )
      }
    }
  }
  return problems
}

/**
 * Lists the asset and licence files to ship.
 *
 * Fails, naming every problem, unless the installed version is the
 * inventory's, the PDF.js licence and the worker exist, each asset directory
 * holds exactly the files the inventory lists (no file missing, none
 * unexpected), and the inventory agrees with the asset groups.
 */
export function listPdfRuntimeFiles(
  pdfjsDirectory: string,
  installedVersion: string,
  inventory: PdfjsDistInventory = PDFJS_DIST_INVENTORY,
): PdfRuntimeFile[] {
  const problems = inventoryProblems(inventory)
  if (installedVersion !== inventory.version) {
    problems.push(`pdfjs-dist ${installedVersion} is installed, but the inventory describes ${inventory.version}`)
  }
  for (const required of ['LICENSE', PDFJS_WORKER_FILE]) {
    if (!existsSync(path.join(pdfjsDirectory, required))) {
      problems.push(`missing ${required}`)
    }
  }
  const files: PdfRuntimeFile[] = [
    // PDF.js itself, including the worker: Apache License 2.0.
    { servedPath: `${PDF_RUNTIME_LICENSE_ROOT}/LICENSE`, sourcePath: path.join(pdfjsDirectory, 'LICENSE') },
  ]
  for (const [directoryName, listed] of Object.entries(inventory.directories)) {
    const directory = path.join(pdfjsDirectory, directoryName)
    if (!existsSync(directory)) {
      problems.push(`missing directory ${directoryName}/`)
      continue
    }
    const expected = inventoryNames(listed)
    const available = readdirSync(directory)
    for (const name of expected.filter((candidate) => !available.includes(candidate)).sort()) {
      problems.push(`missing ${directoryName}/${name}`)
    }
    for (const name of available.filter((candidate) => !expected.includes(candidate)).sort()) {
      problems.push(`unexpected ${directoryName}/${name}`)
    }
    for (const fileName of [...listed.assets].sort()) {
      files.push({
        servedPath: `${PDF_RUNTIME_ASSET_ROOT}/${directoryName}/${fileName}`,
        sourcePath: path.join(directory, fileName),
      })
    }
    for (const license of listed.licenses) {
      files.push({
        servedPath: `${PDF_RUNTIME_LICENSE_ROOT}/${directoryName}/${license}`,
        sourcePath: path.join(directory, license),
      })
    }
  }
  if (problems.length > 0) {
    throw new Error(
      `PDF.js runtime files in ${pdfjsDirectory} do not match the inventory of pdfjs-dist ${inventory.version}: ` +
        `${problems.join('; ')}. Reinstall the dependencies; after a React-PDF or PDF.js update, review ` +
        'vite/pdfjsDistInventory.ts and src/reading/pdfRuntimeAssets.ts.',
    )
  }
  return files
}

/**
 * Maps a request path to a served asset path below "<base>pdfjs/".
 * Returns undefined for requests outside that prefix and null for requests
 * inside it that are not a listed asset.
 */
export function matchPdfRuntimeRequest(requestUrl: string, base: string): string | null | undefined {
  const prefix = `${base.endsWith('/') ? base : `${base}/`}${PDF_RUNTIME_ASSET_ROOT}/`
  const pathname = requestUrl.split(/[?#]/, 1)[0] ?? ''
  if (!pathname.startsWith(prefix)) {
    return undefined
  }
  let servedPath: string
  try {
    servedPath = decodeURIComponent(pathname.slice(prefix.length))
  } catch {
    return null
  }
  return pdfRuntimeAssetSource(servedPath) === null ? null : `${PDF_RUNTIME_ASSET_ROOT}/${servedPath}`
}

function contentType(fileName: string): string {
  return fileName.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream'
}

function notFound(response: ServerResponse) {
  response.statusCode = 404
  response.end()
}

export function pdfjsRuntimeAssets(): Plugin {
  let base = '/'
  let files: PdfRuntimeFile[] = []

  return {
    name: 'fredl:pdfjs-runtime-assets',
    configResolved(config) {
      base = config.base
      const pdfjsDist = locatePdfjsDist(config.root)
      files = listPdfRuntimeFiles(pdfjsDist.directory, pdfjsDist.version)
    },
    configureServer(server) {
      const sources = new Map(files.map((file) => [file.servedPath, file.sourcePath]))
      server.middlewares.use((request, response, next) => {
        const servedPath = matchPdfRuntimeRequest(request.url ?? '', base)
        if (servedPath === undefined) {
          next()
          return
        }
        const sourcePath = servedPath === null ? undefined : sources.get(servedPath)
        if (sourcePath === undefined) {
          notFound(response)
          return
        }
        response.setHeader('Content-Type', contentType(sourcePath))
        response.end(readFileSync(sourcePath))
      })
    },
    generateBundle() {
      for (const file of files) {
        this.emitFile({ type: 'asset', fileName: file.servedPath, source: readFileSync(file.sourcePath) })
      }
    },
  }
}
