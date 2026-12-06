import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, searchForWorkspaceRoot } from 'vite'

// GitHub Pages serves a project site under "/<repository>/".
// Set PLAYGROUND_BASE (for example "/FREDL/") when building for Pages;
// local development and preview use the root path.
const base = process.env['PLAYGROUND_BASE'] ?? '/'

// The approved mascot lives outside the playground. Allow the dev server to
// read only that directory, in addition to the default workspace root.
const mascotDirectory = fileURLToPath(new URL('../assets/brand/mascot', import.meta.url))

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    // Generate the licences of bundled npm dependencies on every build.
    // The licences of the upstream fonts and of the injected Rolldown runtime
    // are kept as files in public/licenses/.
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
