import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ConfigMissing } from './components/ConfigMissing'
import { isSupabaseConfigured } from './lib/supabaseClient'
import './styles/tokens.css'
import './styles/layout.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>{isSupabaseConfigured ? <App /> : <ConfigMissing />}</ErrorBoundary>
  </StrictMode>,
)
