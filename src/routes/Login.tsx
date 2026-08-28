import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input, Label } from '../components/ui/Input'
import { AuthLayout } from '../components/layout/AuthLayout'

export function Login() {
  const { user, signIn, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const { error: signInError } = await signIn(email, password)
    if (signInError) {
      setError('E-mail ou senha inválidos.')
    }
    setSubmitting(false)
  }

  return (
    <AuthLayout>
      <h1 style={{ color: 'var(--lc-navy)', fontSize: '1.3rem', marginTop: 0 }}>Lidera Agenda</h1>
      <p style={{ color: '#6b7280', fontSize: '0.85rem', marginTop: '-0.5rem' }}>
        Acesse com seu e-mail e senha corporativos.
      </p>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <Label>E-mail</Label>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        </div>
        <div>
          <Label>Senha</Label>
          <Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <div style={{ color: 'var(--lc-danger)', fontSize: '0.85rem' }}>{error}</div>}
        <Button type="submit" disabled={submitting} style={{ marginTop: '0.5rem' }}>
          {submitting ? 'Entrando...' : 'Entrar'}
        </Button>
      </form>
      <p style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: '1rem' }}>
        Ainda não tem conta?{' '}
        <Link to="/signup" style={{ color: 'var(--lc-blue)', fontWeight: 600 }}>
          Cadastre-se
        </Link>
      </p>
    </AuthLayout>
  )
}
