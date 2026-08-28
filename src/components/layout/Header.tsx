import { useAuth } from '../../contexts/AuthContext'
import { Button } from '../ui/Button'

const roleLabel: Record<string, string> = {
  admin_master: 'Administrador',
  gerencia: 'Gerência',
  usuario: 'Usuário',
}

export function Header() {
  const { profile, signOut } = useAuth()

  return (
    <header
      style={{
        background: '#fff',
        borderBottom: '1px solid var(--lc-border)',
        padding: '0.9rem 1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <div>
        <div style={{ fontWeight: 600, color: 'var(--lc-navy)' }}>{profile?.full_name ?? '—'}</div>
        <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>
          {profile ? roleLabel[profile.role] : ''}
        </div>
      </div>
      <Button variant="ghost" onClick={() => signOut()}>
        Sair
      </Button>
    </header>
  )
}
