import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages serves a project site under "/<repository>/".
// Set PLAYGROUND_BASE (for example "/FREDL/") when building for Pages;
// local development and preview use the root path.
const base = process.env['PLAYGROUND_BASE'] ?? '/'

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: true,
  },
})
