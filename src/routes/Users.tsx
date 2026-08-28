import { useEffect, useState } from 'react'
import { fetchProfiles, updateProfile, ROLE_OPTIONS } from '../features/users/api'
import type { Profile, UserRole } from '../types/db'
import { Card } from '../components/ui/Card'
import { Select } from '../components/ui/Input'

export function Users() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  function load() {
    setLoading(true)
    fetchProfiles()
      .then(setProfiles)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function handleRoleChange(profile: Profile, role: UserRole) {
    setError(null)
    try {
      await updateProfile(profile.id, { role })
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  async function handleToggleActive(profile: Profile) {
    setError(null)
    try {
      await updateProfile(profile.id, { active: !profile.active })
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div>
      <h1 style={{ color: 'var(--lc-navy)', marginTop: 0 }}>Usuários</h1>
      <p style={{ color: '#6b7280', fontSize: '0.85rem', maxWidth: 640 }}>
        Para criar um novo usuário, convide-o pelo painel do Supabase (Authentication → Invite user) e depois
        defina o papel dele aqui. O cadastro em <code>profiles</code> precisa existir com o mesmo <code>id</code>
        do usuário de autenticação.
      </p>

      {error && <div style={{ color: 'var(--lc-danger)', marginBottom: '1rem' }}>{error}</div>}

      <Card>
        {loading ? (
          <div>Carregando...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--lc-border)' }}>
                <th style={{ padding: '0.5rem' }}>Nome</th>
                <th style={{ padding: '0.5rem' }}>E-mail</th>
                <th style={{ padding: '0.5rem' }}>Papel</th>
                <th style={{ padding: '0.5rem' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                  <td style={{ padding: '0.5rem' }}>{p.full_name}</td>
                  <td style={{ padding: '0.5rem' }}>{p.email}</td>
                  <td style={{ padding: '0.5rem' }}>
                    <Select value={p.role} onChange={(e) => handleRoleChange(p, e.target.value as UserRole)}>
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td style={{ padding: '0.5rem' }}>
                    <button
                      onClick={() => handleToggleActive(p)}
                      style={{
                        border: '1px solid var(--lc-border)',
                        borderRadius: 'var(--lc-radius-sm)',
                        background: p.active ? '#fff' : '#f3f4f6',
                        padding: '0.3rem 0.7rem',
                        cursor: 'pointer',
                      }}
                    >
                      {p.active ? 'Ativo' : 'Inativo'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}
