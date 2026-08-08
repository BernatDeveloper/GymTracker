import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Solo subconjuntos latin / latin-ext (cubren español): evita precachear cirílico, griego, etc.
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
import '@fontsource/inter/latin-ext-400.css'
import '@fontsource/inter/latin-ext-500.css'
import '@fontsource/inter/latin-ext-600.css'
import '@fontsource/inter/latin-ext-700.css'
import '@fontsource/teko/latin-500.css'
import '@fontsource/teko/latin-600.css'
import '@fontsource/teko/latin-700.css'
import '@fontsource/teko/latin-ext-500.css'
import '@fontsource/teko/latin-ext-600.css'
import '@fontsource/teko/latin-ext-700.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
