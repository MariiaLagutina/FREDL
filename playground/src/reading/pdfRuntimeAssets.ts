// Layout of the PDF.js runtime assets that the application serves itself.
//
// PDF.js fetches some data only when a document needs it: character maps,
// standard font programs, WebAssembly image decoders and a CMYK colour
// profile. This module describes which kinds of those files FREDL serves,
// where they live in pdfjs-dist, and at which URL the browser finds them; the
// PDF viewer passes the matching URLs to PDF.js. Nothing is fetched from a
// CDN.
//
// The exact file names for the pinned pdfjs-dist version are listed in
// vite/pdfjsDistInventory.ts, which stays out of the browser bundle. The Vite
// plugin in vite/pdfjsRuntimeAssets.ts copies the inventory's files into the
// build and serves them in development, and stops unless the inventory, these
// groups and the installed package agree exactly.
//
// The module is pure: it has no access to the DOM or to the file system.

/** Directory, below the application base path, that holds the PDF.js assets. */
export const PDF_RUNTIME_ASSET_ROOT = 'pdfjs'

/** Directory, below the application base path, that holds their licence notices. */
export const PDF_RUNTIME_LICENSE_ROOT = 'licenses/pdfjs-dist'

/** PDF.js document parameters that point at an asset directory. */
export type PdfRuntimeAssetOption = 'cMapUrl' | 'standardFontDataUrl' | 'wasmUrl' | 'iccUrl'

export interface PdfRuntimeAssetGroup {
  /** The PDF.js document parameter that receives this directory's URL. */
  readonly option: PdfRuntimeAssetOption
  /** Directory name inside pdfjs-dist, reused unchanged in the served URL. */
  readonly directory: string
  /**
   * Decides which files of the directory may be served. It must select
   * exactly the assets that vite/pdfjsDistInventory.ts lists for the directory.
   */
  readonly includes: (fileName: string) => boolean
  /** Licence files of the directory, shipped under PDF_RUNTIME_LICENSE_ROOT. */
  readonly licenses: readonly string[]
  /** Why the group is needed; kept next to the list for reviewers. */
  readonly reason: string
}

const only =
  (...names: string[]) =>
  (fileName: string): boolean =>
    names.includes(fileName)

export const PDF_RUNTIME_ASSET_GROUPS: readonly PdfRuntimeAssetGroup[] = [
  {
    option: 'cMapUrl',
    directory: 'cmaps',
    includes: (fileName) => fileName.endsWith('.bcmap'),
    licenses: ['LICENSE'],
    reason:
      'Predefined CMaps for CID fonts that do not embed their encoding, mostly Chinese, Japanese and Korean text. Fetched only for such fonts.',
  },
  {
    option: 'standardFontDataUrl',
    directory: 'standard_fonts',
    // With system fonts enabled (the browser default), PDF.js fetches only
    // these two programs; the other standard fonts use local system fonts.
    includes: only('FoxitSymbol.pfb', 'FoxitDingbats.pfb'),
    licenses: ['LICENSE_FOXIT'],
    reason:
      'Glyphs for non-embedded Symbol and ZapfDingbats fonts. Older scientific PDFs use the Symbol font for Greek letters and mathematical operators.',
  },
  {
    option: 'wasmUrl',
    directory: 'wasm',
    includes: only('openjpeg.wasm', 'jbig2.wasm', 'qcms_bg.wasm'),
    licenses: [
      'LICENSE_OPENJPEG',
      'LICENSE_PDFJS_OPENJPEG',
      'LICENSE_JBIG2',
      'LICENSE_PDFJS_JBIG2',
      'LICENSE_QCMS',
      'LICENSE_PDFJS_QCMS',
    ],
    reason:
      'JPEG 2000 and JBIG2 image decoders, common in scanned journal pages, and ICC colour conversion. Fetched only when a document needs them.',
  },
  {
    option: 'iccUrl',
    directory: 'iccs',
    includes: (fileName) => fileName.endsWith('.icc'),
    licenses: ['LICENSE'],
    reason: 'CMYK colour profile for print-oriented figures. Fetched only for CMYK content.',
  },
]

/** The document parameters that make PDF.js load its assets from FREDL itself. */
export type PdfRuntimeAssetUrls = Readonly<Record<PdfRuntimeAssetOption, string>>

/**
 * Absolute URLs of the asset directories.
 *
 * `baseUrl` is the application base path (Vite's BASE_URL, for example "/" or
 * "/FREDL/"); `documentBaseUri` is the page address it is resolved against.
 * PDF.js requires directory URLs with a trailing slash.
 */
export function pdfRuntimeAssetUrls(baseUrl: string, documentBaseUri: string): PdfRuntimeAssetUrls {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const directoryUrl = (directory: string) =>
    new URL(`${base}${PDF_RUNTIME_ASSET_ROOT}/${directory}/`, documentBaseUri).href
  const urls: Partial<Record<PdfRuntimeAssetOption, string>> = {}
  for (const group of PDF_RUNTIME_ASSET_GROUPS) {
    urls[group.option] = directoryUrl(group.directory)
  }
  return urls as PdfRuntimeAssetUrls
}

/**
 * Finds the pdfjs-dist file for a served asset path such as
 * "cmaps/UniGB-UCS2-H.bcmap". Returns null for any path that is not one of
 * the listed assets, so nothing else in the package can be reached.
 */
export function pdfRuntimeAssetSource(servedPath: string): { directory: string; fileName: string } | null {
  const parts = servedPath.split('/')
  if (parts.length !== 2) {
    return null
  }
  const [directory, fileName] = parts as [string, string]
  const group = PDF_RUNTIME_ASSET_GROUPS.find((candidate) => candidate.directory === directory)
  if (group === undefined || fileName === '' || fileName.startsWith('.') || !group.includes(fileName)) {
    return null
  }
  return { directory, fileName }
}
