import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './styles.css'
import './views.css'
import { App } from './App'

if (window.self !== window.top && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') {
  let crossOrigin = true
  try { crossOrigin = window.top?.location.origin !== window.location.origin } catch { crossOrigin = true }
  if (crossOrigin) {
    document.documentElement.style.display = 'none'
    try { window.top?.location.replace(window.location.href) } catch {}
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
