import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts.ts'
import './styles.css'
import { App } from './App.tsx'
import { createLocalQuestionStore } from './persistence/localQuestionStore.ts'
import { createLocalThoughtStore } from './persistence/localThoughtStore.ts'

const root = document.getElementById('root')
if (root === null) {
  throw new Error('Missing #root element')
}

createRoot(root).render(
  <StrictMode>
    <App
      questionStore={createLocalQuestionStore()}
      thoughtStore={createLocalThoughtStore()}
      preferenceStorage={() => globalThis.localStorage}
    />
  </StrictMode>,
)
