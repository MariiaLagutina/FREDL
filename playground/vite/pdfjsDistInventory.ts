// Complete inventory of the PDF.js runtime asset directories in the pinned
// pdfjs-dist version.
//
// Every file of `cmaps/`, `standard_fonts/`, `wasm/` and `iccs/` is listed
// once, as a shipped asset, a shipped licence file, or a file that is
// deliberately not shipped, with the reason. The Vite plugin in
// pdfjsRuntimeAssets.ts stops the build, and the development server, unless
// the installed package has exactly these files and this version, and unless
// the inventory agrees with the asset groups in src/reading/pdfRuntimeAssets.ts.
// A missing, renamed or unexpected file therefore needs a review here.
//
// The inventory is used only by the build. It is kept out of the browser
// bundle, which needs only the directory URLs.
//
// To review a new pdfjs-dist version, compare `ls` of each directory with the
// lists below, decide for every new file whether it is shipped, and follow
// "When React-PDF or PDF.js is updated" in docs/product-decisions.md (PD-011).

export interface ExcludedPdfjsFiles {
  readonly names: readonly string[]
  readonly reason: string
}

export interface PdfjsDirectoryInventory {
  /** Files copied into the build and served below "<base>pdfjs/". */
  readonly assets: readonly string[]
  /** Licence files copied below "<base>licenses/pdfjs-dist/". */
  readonly licenses: readonly string[]
  /** Files that are present in the package but deliberately not shipped. */
  readonly excluded: readonly ExcludedPdfjsFiles[]
}

export interface PdfjsDistInventory {
  readonly version: string
  /** Keyed by directory name inside pdfjs-dist. */
  readonly directories: Readonly<Record<string, PdfjsDirectoryInventory>>
}

export const PDFJS_DIST_INVENTORY: PdfjsDistInventory = {
  version: '6.5.438',
  directories: {
    cmaps: {
      // All 168 predefined CMaps. PDF.js chooses one by the name a PDF gives,
      // so none can be left out.
      assets: [
        '78-EUC-H.bcmap', '78-EUC-V.bcmap', '78-H.bcmap', '78-RKSJ-H.bcmap',
        '78-RKSJ-V.bcmap', '78-V.bcmap', '78ms-RKSJ-H.bcmap', '78ms-RKSJ-V.bcmap',
        '83pv-RKSJ-H.bcmap', '90ms-RKSJ-H.bcmap', '90ms-RKSJ-V.bcmap', '90msp-RKSJ-H.bcmap',
        '90msp-RKSJ-V.bcmap', '90pv-RKSJ-H.bcmap', '90pv-RKSJ-V.bcmap', 'Add-H.bcmap',
        'Add-RKSJ-H.bcmap', 'Add-RKSJ-V.bcmap', 'Add-V.bcmap', 'Adobe-CNS1-0.bcmap',
        'Adobe-CNS1-1.bcmap', 'Adobe-CNS1-2.bcmap', 'Adobe-CNS1-3.bcmap', 'Adobe-CNS1-4.bcmap',
        'Adobe-CNS1-5.bcmap', 'Adobe-CNS1-6.bcmap', 'Adobe-CNS1-UCS2.bcmap', 'Adobe-GB1-0.bcmap',
        'Adobe-GB1-1.bcmap', 'Adobe-GB1-2.bcmap', 'Adobe-GB1-3.bcmap', 'Adobe-GB1-4.bcmap',
        'Adobe-GB1-5.bcmap', 'Adobe-GB1-UCS2.bcmap', 'Adobe-Japan1-0.bcmap', 'Adobe-Japan1-1.bcmap',
        'Adobe-Japan1-2.bcmap', 'Adobe-Japan1-3.bcmap', 'Adobe-Japan1-4.bcmap', 'Adobe-Japan1-5.bcmap',
        'Adobe-Japan1-6.bcmap', 'Adobe-Japan1-UCS2.bcmap', 'Adobe-Korea1-0.bcmap', 'Adobe-Korea1-1.bcmap',
        'Adobe-Korea1-2.bcmap', 'Adobe-Korea1-UCS2.bcmap', 'B5-H.bcmap', 'B5-V.bcmap',
        'B5pc-H.bcmap', 'B5pc-V.bcmap', 'CNS-EUC-H.bcmap', 'CNS-EUC-V.bcmap',
        'CNS1-H.bcmap', 'CNS1-V.bcmap', 'CNS2-H.bcmap', 'CNS2-V.bcmap',
        'ETHK-B5-H.bcmap', 'ETHK-B5-V.bcmap', 'ETen-B5-H.bcmap', 'ETen-B5-V.bcmap',
        'ETenms-B5-H.bcmap', 'ETenms-B5-V.bcmap', 'EUC-H.bcmap', 'EUC-V.bcmap',
        'Ext-H.bcmap', 'Ext-RKSJ-H.bcmap', 'Ext-RKSJ-V.bcmap', 'Ext-V.bcmap',
        'GB-EUC-H.bcmap', 'GB-EUC-V.bcmap', 'GB-H.bcmap', 'GB-V.bcmap',
        'GBK-EUC-H.bcmap', 'GBK-EUC-V.bcmap', 'GBK2K-H.bcmap', 'GBK2K-V.bcmap',
        'GBKp-EUC-H.bcmap', 'GBKp-EUC-V.bcmap', 'GBT-EUC-H.bcmap', 'GBT-EUC-V.bcmap',
        'GBT-H.bcmap', 'GBT-V.bcmap', 'GBTpc-EUC-H.bcmap', 'GBTpc-EUC-V.bcmap',
        'GBpc-EUC-H.bcmap', 'GBpc-EUC-V.bcmap', 'H.bcmap', 'HKdla-B5-H.bcmap',
        'HKdla-B5-V.bcmap', 'HKdlb-B5-H.bcmap', 'HKdlb-B5-V.bcmap', 'HKgccs-B5-H.bcmap',
        'HKgccs-B5-V.bcmap', 'HKm314-B5-H.bcmap', 'HKm314-B5-V.bcmap', 'HKm471-B5-H.bcmap',
        'HKm471-B5-V.bcmap', 'HKscs-B5-H.bcmap', 'HKscs-B5-V.bcmap', 'Hankaku.bcmap',
        'Hiragana.bcmap', 'KSC-EUC-H.bcmap', 'KSC-EUC-V.bcmap', 'KSC-H.bcmap',
        'KSC-Johab-H.bcmap', 'KSC-Johab-V.bcmap', 'KSC-V.bcmap', 'KSCms-UHC-H.bcmap',
        'KSCms-UHC-HW-H.bcmap', 'KSCms-UHC-HW-V.bcmap', 'KSCms-UHC-V.bcmap', 'KSCpc-EUC-H.bcmap',
        'KSCpc-EUC-V.bcmap', 'Katakana.bcmap', 'NWP-H.bcmap', 'NWP-V.bcmap',
        'RKSJ-H.bcmap', 'RKSJ-V.bcmap', 'Roman.bcmap', 'UniCNS-UCS2-H.bcmap',
        'UniCNS-UCS2-V.bcmap', 'UniCNS-UTF16-H.bcmap', 'UniCNS-UTF16-V.bcmap', 'UniCNS-UTF32-H.bcmap',
        'UniCNS-UTF32-V.bcmap', 'UniCNS-UTF8-H.bcmap', 'UniCNS-UTF8-V.bcmap', 'UniGB-UCS2-H.bcmap',
        'UniGB-UCS2-V.bcmap', 'UniGB-UTF16-H.bcmap', 'UniGB-UTF16-V.bcmap', 'UniGB-UTF32-H.bcmap',
        'UniGB-UTF32-V.bcmap', 'UniGB-UTF8-H.bcmap', 'UniGB-UTF8-V.bcmap', 'UniJIS-UCS2-H.bcmap',
        'UniJIS-UCS2-HW-H.bcmap', 'UniJIS-UCS2-HW-V.bcmap', 'UniJIS-UCS2-V.bcmap', 'UniJIS-UTF16-H.bcmap',
        'UniJIS-UTF16-V.bcmap', 'UniJIS-UTF32-H.bcmap', 'UniJIS-UTF32-V.bcmap', 'UniJIS-UTF8-H.bcmap',
        'UniJIS-UTF8-V.bcmap', 'UniJIS2004-UTF16-H.bcmap', 'UniJIS2004-UTF16-V.bcmap', 'UniJIS2004-UTF32-H.bcmap',
        'UniJIS2004-UTF32-V.bcmap', 'UniJIS2004-UTF8-H.bcmap', 'UniJIS2004-UTF8-V.bcmap', 'UniJISPro-UCS2-HW-V.bcmap',
        'UniJISPro-UCS2-V.bcmap', 'UniJISPro-UTF8-V.bcmap', 'UniJISX0213-UTF32-H.bcmap', 'UniJISX0213-UTF32-V.bcmap',
        'UniJISX02132004-UTF32-H.bcmap', 'UniJISX02132004-UTF32-V.bcmap', 'UniKS-UCS2-H.bcmap', 'UniKS-UCS2-V.bcmap',
        'UniKS-UTF16-H.bcmap', 'UniKS-UTF16-V.bcmap', 'UniKS-UTF32-H.bcmap', 'UniKS-UTF32-V.bcmap',
        'UniKS-UTF8-H.bcmap', 'UniKS-UTF8-V.bcmap', 'V.bcmap', 'WP-Symbol.bcmap',
      ],
      licenses: ['LICENSE'],
      excluded: [],
    },
    standard_fonts: {
      assets: ['FoxitDingbats.pfb', 'FoxitSymbol.pfb'],
      licenses: ['LICENSE_FOXIT'],
      excluded: [
        {
          names: [
            'FoxitFixed.pfb',
            'FoxitFixedBold.pfb',
            'FoxitFixedBoldItalic.pfb',
            'FoxitFixedItalic.pfb',
            'FoxitSerif.pfb',
            'FoxitSerifBold.pfb',
            'FoxitSerifBoldItalic.pfb',
            'FoxitSerifItalic.pfb',
          ],
          reason: 'Not requested while system fonts are enabled, the default in browsers.',
        },
        {
          names: [
            'LICENSE_LIBERATION',
            'LiberationSans-Bold.ttf',
            'LiberationSans-BoldItalic.ttf',
            'LiberationSans-Italic.ttf',
            'LiberationSans-Regular.ttf',
          ],
          reason:
            'Liberation Sans stays excluded (GPL v2 with font exceptions); a system font is used instead. See PD-011.',
        },
      ],
    },
    wasm: {
      assets: ['jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm'],
      licenses: [
        'LICENSE_JBIG2',
        'LICENSE_OPENJPEG',
        'LICENSE_PDFJS_JBIG2',
        'LICENSE_PDFJS_OPENJPEG',
        'LICENSE_PDFJS_QCMS',
        'LICENSE_QCMS',
      ],
      excluded: [
        {
          names: ['LICENSE_PDFJS_QUICKJS', 'LICENSE_QUICKJS', 'quickjs-eval.js', 'quickjs-eval.wasm'],
          reason: 'JavaScript engine for PDF scripting, which React-PDF does not enable.',
        },
        {
          names: ['jbig2_nowasm_fallback.js', 'openjpeg_nowasm_fallback.js'],
          reason: 'Decoders for browsers without WebAssembly; all supported browsers have it.',
        },
      ],
    },
    iccs: {
      assets: ['CGATS001Compat-v2-micro.icc'],
      licenses: ['LICENSE'],
      excluded: [],
    },
  },
}
