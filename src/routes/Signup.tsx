import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input, Label } from '../components/ui/Input'
import { AuthLayout } from '../components/layout/AuthLayout'

export function Signup() {
  const { user, loading } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  if (!loading && user) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (signUpError) {
      setError(signUpError.message)
    } else {
      setDone(true)
    }
    setSubmitting(false)
  }

  if (done) {
    return (
      <AuthLayout>
        <h1 style={{ color: 'var(--lc-navy)', fontSize: '1.3rem', marginTop: 0 }}>Conta criada</h1>
        <p style={{ color: '#1a1a1a', fontSize: '0.9rem' }}>
          Se a confirmação por e-mail estiver habilitada, verifique sua caixa de entrada antes de entrar. Depois
          de fazer login pela primeira vez, peça a um administrador para liberar seu papel de acesso na tela
          Usuários.
        </p>
        <Link to="/login" style={{ color: 'var(--lc-blue)', fontWeight: 600, fontSize: '0.9rem' }}>
          Ir para o login
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <h1 style={{ color: 'var(--lc-navy)', fontSize: '1.3rem', marginTop: 0 }}>Criar conta — Lidera Agenda</h1>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <Label>Nome completo</Label>
          <Input required value={fullName} onChange={(e) => setFullName(e.target.value)} autoFocus />
        </div>
        <div>
          <Label>E-mail</Label>
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <Label>Senha</Label>
          <Input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {error && <div style={{ color: 'var(--lc-danger)', fontSize: '0.85rem' }}>{error}</div>}
        <Button type="submit" disabled={submitting} style={{ marginTop: '0.5rem' }}>
          {submitting ? 'Criando conta...' : 'Criar conta'}
        </Button>
      </form>
      <p style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: '1rem' }}>
        Já tem conta?{' '}
        <Link to="/login" style={{ color: 'var(--lc-blue)', fontWeight: 600 }}>
          Entrar
        </Link>
      </p>
    </AuthLayout>
  )
}
