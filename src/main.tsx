import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
<<<<<<< HEAD
=======

>>>>>>> 5ee53d1f42b1653c5dd6737d732ef75cfa85db6a
import '@fontsource/space-grotesk/500.css'
import '@fontsource/space-grotesk/600.css'
import '@fontsource/space-grotesk/700.css'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/jetbrains-mono/400.css'
import '@fontsource/jetbrains-mono/500.css'
import '@fontsource/syne/800.css'
import '@fontsource/noto-sans-arabic/400.css'
import '@fontsource/noto-sans-arabic/500.css'
import '@fontsource/noto-sans-arabic/600.css'
import '@fontsource/noto-sans-arabic/700.css'
import './index.css'
import App from './App.tsx'
import { I18nProvider, loadArabic, storedLang } from './lib/i18n'

<<<<<<< HEAD
=======

>>>>>>> 5ee53d1f42b1653c5dd6737d732ef75cfa85db6a
const app = window.__BENCH_APP__
if (app) {
  const alive = () => fetch('/__bench/alive', { method: 'POST', headers: { 'X-Rarvon-Key': app.key } }).catch(() => undefined)
  void alive()
  setInterval(alive, 5000)
  window.addEventListener('pagehide', () => navigator.sendBeacon(`/__bench/bye?key=${app.key}`))
}

if (import.meta.env.PROD && !app && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}

<<<<<<< HEAD
=======

>>>>>>> 5ee53d1f42b1653c5dd6737d732ef75cfa85db6a
window.addEventListener('vite:preloadError', (event) => {
  try {
    if (sessionStorage.getItem('bench-reloaded-for-update')) return
    sessionStorage.setItem('bench-reloaded-for-update', '1')
  } catch {
    return
  }
  event.preventDefault()
  window.location.reload()
})

async function start() {
  const initialDict = storedLang() === 'ar' ? await loadArabic().catch(() => undefined) : undefined
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <I18nProvider initialDict={initialDict}>
        <App />
      </I18nProvider>
    </StrictMode>,
  )
}
void start()
