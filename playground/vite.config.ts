import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, searchForWorkspaceRoot } from 'vite'
import { pdfjsRuntimeAssets } from './vite/pdfjsRuntimeAssets.ts'

// GitHub Pages serves a project site under "/<repository>/".
// Set PLAYGROUND_BASE (for example "/FREDL/") when building for Pages;
// local development and preview use the root path.
const base = process.env['PLAYGROUND_BASE'] ?? '/'

// Brand assets live outside the playground. The dev server may read files
// directly only from the workspace root and the mascot directory listed below.
// Assets the application imports, such as the thinking-retriever illustration
// in assets/brand/illustrations, are served by Vite as modules without being
// listed here; other files outside these paths are refused.
const mascotDirectory = fileURLToPath(new URL('../assets/brand/mascot', import.meta.url))

export default defineConfig({
  base,
  // pdfjsRuntimeAssets serves the PDF.js character maps, fonts, decoders and
  // colour profile locally, with their licences; see vite/pdfjsRuntimeAssets.ts.
  plugins: [react(), pdfjsRuntimeAssets()],
  build: {
    // Generate the licences of bundled npm dependencies on every build.
    // The licences of the upstream fonts and of the injected Rolldown runtime
    // are kept as files in public/licenses/. The PDF.js worker and runtime
    // assets are not bundled code; their licences are emitted by
    // pdfjsRuntimeAssets into licenses/pdfjs-dist/.
    license: { fileName: 'licenses/third-party-code.md' },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    fs: {
      allow: [searchForWorkspaceRoot(process.cwd()), mascotDirectory],
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
})
