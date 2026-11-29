import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import './layout.css'
import './components/clientProfile.css'
import './pages/agendamentos/appointments.css'
import { BrowserRouter } from 'react-router-dom'
import { applyStoredTheme } from './lib/theme'

if (window.location.pathname.startsWith('/aluno')) {
  // App instalável do aluno (PWA): manifesto, ícone e service worker só nesta área.
  const head = document.head
  const add = (tag, attrs) => head.appendChild(Object.assign(document.createElement(tag), attrs))
  add('link', { rel: 'manifest', href: '/aluno/manifest.webmanifest' })
  add('link', { rel: 'apple-touch-icon', href: '/aluno/apple-touch-icon.png' })
  add('meta', { name: 'theme-color', content: '#4c091b' })
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' })
  add('meta', { name: 'apple-mobile-web-app-title', content: 'Meu Treino' })
  document.title = 'Meu Treino'
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    window.__alunoInstallPrompt = event
    window.dispatchEvent(new Event('aluno-install-ready'))
  })
  if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/aluno-sw.js', { scope: '/aluno' }).catch(() => {})
} else {
  applyStoredTheme()
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    
    <BrowserRouter>
      <App />
    </BrowserRouter>

  </StrictMode>,
)
