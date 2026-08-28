import { useEffect, useState } from 'react'
import { createClient, fetchClients, updateClient } from '../features/clients/api'
import type { Client } from '../types/db'
import { useAuth } from '../contexts/AuthContext'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input, Label } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'

export function Clients() {
  const { role } = useAuth()
  const canEdit = role === 'admin_master'
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Client | 'new' | null>(null)

  function load() {
    setLoading(true)
    fetchClients()
      .then(setClients)
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ color: 'var(--lc-navy)' }}>Clientes</h1>
        {canEdit && <Button onClick={() => setEditing('new')}>Novo cliente</Button>}
      </div>

      <Card>
        {loading ? (
          <div>Carregando...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--lc-border)' }}>
                <th style={{ padding: '0.5rem' }}>Nome</th>
                <th style={{ padding: '0.5rem' }}>CNPJ</th>
                <th style={{ padding: '0.5rem' }}>Status</th>
                {canEdit && <th style={{ padding: '0.5rem' }}>Ações</th>}
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                  <td style={{ padding: '0.5rem' }}>{c.name}</td>
                  <td style={{ padding: '0.5rem' }}>{c.cnpj ?? '—'}</td>
                  <td style={{ padding: '0.5rem' }}>{c.active ? 'Ativo' : 'Inativo'}</td>
                  {canEdit && (
                    <td style={{ padding: '0.5rem' }}>
                      <Button variant="ghost" onClick={() => setEditing(c)}>
                        Editar
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {editing && (
        <ClientModal
          client={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            load()
          }}
        />
      )}
    </div>
  )
}

function ClientModal({
  client,
  onClose,
  onSaved,
}: {
  client: Client | null
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(client?.name ?? '')
  const [cnpj, setCnpj] = useState(client?.cnpj ?? '')
  const [active, setActive] = useState(client?.active ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      if (client) {
        await updateClient(client.id, { name, cnpj, active })
      } else {
        await createClient({ name, cnpj })
      }
      onSaved()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={client ? 'Editar cliente' : 'Novo cliente'} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <Label>Nome</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>CNPJ</Label>
          <Input value={cnpj ?? ''} onChange={(e) => setCnpj(e.target.value)} />
        </div>
        {client && (
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Ativo
          </label>
        )}
        {error && <div style={{ color: 'var(--lc-danger)', fontSize: '0.85rem' }}>{error}</div>}
        <Button onClick={handleSave} disabled={saving || !name}>
          {saving ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>
    </Modal>
  )
}
