import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('Erro não tratado:', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#f4f6f8',
            padding: '2rem',
          }}
        >
          <div style={{ maxWidth: 640, background: '#fff', borderRadius: 12, padding: '1.5rem 2rem', boxShadow: '0 4px 16px rgba(10,47,107,0.1)' }}>
            <h1 style={{ color: '#0a2f6b', fontSize: '1.2rem' }}>Erro ao carregar a aplicação</h1>
            <pre style={{ whiteSpace: 'pre-wrap', color: '#d1483f', fontSize: '0.85rem' }}>
              {this.state.error.message}
            </pre>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
