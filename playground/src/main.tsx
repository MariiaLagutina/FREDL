import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.ts'
import './styles.css'
import { App } from './App.tsx'
import { createLocalQuestionStore } from './persistence/localQuestionStore.ts'
import { createLocalThoughtStore } from './persistence/localThoughtStore.ts'
import { selectSurface } from './surface.ts'

// Loaded on demand: React-PDF and PDF.js are fetched only when the technical
// viewer is opened, never for the My questions page.
const PdfViewerSandbox = lazy(() => import('./reading/PdfViewerSandbox.tsx'))

const root = document.getElementById('root')
if (root === null) {
  throw new Error('Missing #root element')
}

createRoot(root).render(
  <StrictMode>
    {selectSurface(globalThis.location.search) === 'pdf-viewer' ? (
      <Suspense fallback={<p>Loading the PDF viewer…</p>}>
        <PdfViewerSandbox />
      </Suspense>
    ) : (
      <App
        questionStore={createLocalQuestionStore()}
        thoughtStore={createLocalThoughtStore()}
        preferenceStorage={() => globalThis.localStorage}
      />
    )}
  </StrictMode>,
)
