import { useEffect, useState } from 'react'
import { createClient, fetchClients, TAX_REGIME_OPTIONS, updateClient, type ClientInput } from '../features/clients/api'
import type { Client } from '../types/db'
import { useAuth } from '../contexts/AuthContext'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input, Label, Select } from '../components/ui/Input'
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
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ color: 'var(--lc-navy)' }}>Clientes</h1>
        {canEdit && <Button onClick={() => setEditing('new')}>Novo cliente</Button>}
      </div>

      <Card>
        {loading ? (
          <div>Carregando...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--lc-border)' }}>
                  <th style={{ padding: '0.5rem' }}>ID</th>
                  <th style={{ padding: '0.5rem' }}>Razão Social / Nome</th>
                  <th style={{ padding: '0.5rem' }}>CNPJ / CPF</th>
                  <th style={{ padding: '0.5rem' }}>Regime Tributário</th>
                  <th style={{ padding: '0.5rem' }}>Possui Funcionários?</th>
                  <th style={{ padding: '0.5rem' }}>Sócio / Contato</th>
                  <th style={{ padding: '0.5rem' }}>E-mail / Notificação</th>
                  <th style={{ padding: '0.5rem' }}>Status</th>
                  {canEdit && <th style={{ padding: '0.5rem' }}>Ações</th>}
                </tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                    <td style={{ padding: '0.5rem' }}>{c.code}</td>
                    <td style={{ padding: '0.5rem' }}>{c.name}</td>
                    <td style={{ padding: '0.5rem' }}>{c.cnpj ?? '—'}</td>
                    <td style={{ padding: '0.5rem' }}>{c.tax_regime ?? '—'}</td>
                    <td style={{ padding: '0.5rem' }}>{c.has_employees ? 'Sim' : 'Não'}</td>
                    <td style={{ padding: '0.5rem' }}>{c.contact_name ?? '—'}</td>
                    <td style={{ padding: '0.5rem' }}>{c.contact_email ?? '—'}</td>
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
          </div>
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
  const [taxRegime, setTaxRegime] = useState(client?.tax_regime ?? '')
  const [hasEmployees, setHasEmployees] = useState(client?.has_employees ?? false)
  const [contactName, setContactName] = useState(client?.contact_name ?? '')
  const [contactEmail, setContactEmail] = useState(client?.contact_email ?? '')
  const [active, setActive] = useState(client?.active ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    setSaving(true)
    setError(null)
    const input: ClientInput = {
      name,
      cnpj: cnpj || null,
      tax_regime: (taxRegime || null) as ClientInput['tax_regime'],
      has_employees: hasEmployees,
      contact_name: contactName || null,
      contact_email: contactEmail || null,
    }
    try {
      if (client) {
        await updateClient(client.id, { ...input, active })
      } else {
        await createClient(input)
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
          <Label>Razão Social / Nome</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>CNPJ / CPF</Label>
          <Input value={cnpj ?? ''} onChange={(e) => setCnpj(e.target.value)} />
        </div>
        <div>
          <Label>Regime Tributário</Label>
          <Select value={taxRegime ?? ''} onChange={(e) => setTaxRegime(e.target.value)}>
            <option value="">Selecione</option>
            {TAX_REGIME_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
          <input type="checkbox" checked={hasEmployees} onChange={(e) => setHasEmployees(e.target.checked)} />
          Possui funcionários
        </label>
        <div>
          <Label>Sócio / Contato</Label>
          <Input value={contactName ?? ''} onChange={(e) => setContactName(e.target.value)} />
        </div>
        <div>
          <Label>E-mail / Notificação</Label>
          <Input type="email" value={contactEmail ?? ''} onChange={(e) => setContactEmail(e.target.value)} />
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
