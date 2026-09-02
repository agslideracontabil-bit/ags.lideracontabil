import { useEffect, useState } from 'react'
import { createUser, fetchProfiles, updateProfile, ROLE_OPTIONS } from '../features/users/api'
import type { Profile, UserRole } from '../types/db'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input, Label, Select } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'

export function Users() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showNewUser, setShowNewUser] = useState(false)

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
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ color: 'var(--lc-navy)', marginTop: 0 }}>Usuários</h1>
        <Button onClick={() => setShowNewUser(true)}>Novo usuário</Button>
      </div>

      {error && <div style={{ color: 'var(--lc-danger)', marginBottom: '1rem' }}>{error}</div>}

      <Card>
        {loading ? (
          <div>Carregando...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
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
          </div>
        )}
      </Card>

      {showNewUser && (
        <NewUserModal
          onClose={() => setShowNewUser(false)}
          onCreated={() => {
            setShowNewUser(false)
            load()
          }}
        />
      )}
    </div>
  )
}

function NewUserModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('usuario')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      await createUser({ email, full_name: fullName, password, role })
      onCreated()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Novo usuário" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <Label>Nome completo</Label>
          <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div>
          <Label>E-mail</Label>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <Label>Senha provisória</Label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            placeholder="mínimo 6 caracteres"
          />
        </div>
        <div>
          <Label>Papel</Label>
          <Select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </div>
        {error && <div style={{ color: 'var(--lc-danger)', fontSize: '0.85rem' }}>{error}</div>}
        <Button onClick={handleSave} disabled={saving || !fullName || !email || password.length < 6}>
          {saving ? 'Criando...' : 'Criar usuário'}
        </Button>
      </div>
    </Modal>
  )
}
