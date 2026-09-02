import { useEffect, useState } from 'react'
import {
  AREA_OPTIONS,
  completeInstance,
  createObligation,
  deleteClientDate,
  DUE_RULE_OPTIONS,
  fetchClientDates,
  fetchInstanceHistory,
  fetchInstances,
  fetchObligations,
  fetchRecipientIds,
  setRecipients,
  TAX_REGIME_FILTER_OPTIONS,
  updateObligation,
  upsertClientDate,
  type ObligationInput,
} from '../features/obligations/api'
import { fetchClients } from '../features/clients/api'
import { fetchProfiles } from '../features/users/api'
import type {
  AuditLogEntry,
  Client,
  Obligation,
  ObligationClientDate,
  ObligationInstanceWithRelations,
  Profile,
} from '../types/db'
import { useAuth } from '../contexts/AuthContext'
import { formatDateBR } from '../lib/date'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input, Label, Select } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'

function daysUntilDue(dueDateISO: string): number {
  const due = new Date(`${dueDateISO}T00:00:00Z`).getTime()
  const today = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`).getTime()
  return Math.round((due - today) / (1000 * 60 * 60 * 24))
}

function competenciaLabel(dueDateISO: string): string {
  const [year, month] = dueDateISO.split('-')
  return `${month}/${year}`
}

function dataPrevistaEnvio(dueDateISO: string, clientNoticeDays: number | null): string {
  if (clientNoticeDays == null) return '—'
  const due = new Date(`${dueDateISO}T00:00:00Z`)
  due.setUTCDate(due.getUTCDate() - clientNoticeDays)
  return formatDateBR(due.toISOString().slice(0, 10))
}

function statusAlerta(instance: ObligationInstanceWithRelations): { label: string; color: string } {
  if (instance.status === 'concluida') return { label: 'OK - ENTREGUE', color: 'var(--lc-success)' }
  const remaining = daysUntilDue(instance.due_date)
  const alertWindow = instance.obligation?.alert_days_before ?? 5
  if (remaining < 0) return { label: 'ATRASADO', color: 'var(--lc-danger)' }
  if (remaining <= alertWindow) return { label: 'ATENÇÃO', color: 'var(--lc-warning)' }
  return { label: 'NO PRAZO', color: '#6b7280' }
}

export function Obligations() {
  const { role } = useAuth()
  const canEdit = role === 'admin_master'
  const [obligations, setObligations] = useState<Obligation[]>([])
  const [instances, setInstances] = useState<ObligationInstanceWithRelations[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Obligation | 'new' | null>(null)
  const [historyInstance, setHistoryInstance] = useState<ObligationInstanceWithRelations | null>(null)
  const [error, setError] = useState<string | null>(null)

  function load() {
    setLoading(true)
    Promise.all([fetchObligations(), fetchInstances()])
      .then(([o, i]) => {
        setObligations(o)
        setInstances(i)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function handleComplete(id: string) {
    setError(null)
    try {
      await completeInstance(id)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ color: 'var(--lc-navy)' }}>Obrigações e Rotinas</h1>
        {canEdit && <Button onClick={() => setEditing('new')}>Nova obrigação</Button>}
      </div>

      {error && <div style={{ color: 'var(--lc-danger)', marginBottom: '1rem' }}>{error}</div>}

      <Card style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1rem', color: 'var(--lc-navy)', marginTop: 0 }}>Cadastro</h2>
        {loading ? (
          <div>Carregando...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--lc-border)' }}>
                  <th style={{ padding: '0.5rem' }}>Cód</th>
                  <th style={{ padding: '0.5rem' }}>Nome</th>
                  <th style={{ padding: '0.5rem' }}>Área</th>
                  <th style={{ padding: '0.5rem' }}>Regime</th>
                  <th style={{ padding: '0.5rem' }}>Regra de Vencimento</th>
                  <th style={{ padding: '0.5rem' }}>Dias Alerta</th>
                  <th style={{ padding: '0.5rem' }}>Status</th>
                  {canEdit && <th style={{ padding: '0.5rem' }}>Ações</th>}
                </tr>
              </thead>
              <tbody>
                {obligations.map((o) => (
                  <tr key={o.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                    <td style={{ padding: '0.5rem' }}>{o.code}</td>
                    <td style={{ padding: '0.5rem' }}>{o.name}</td>
                    <td style={{ padding: '0.5rem' }}>{o.area}</td>
                    <td style={{ padding: '0.5rem' }}>{o.tax_regime ?? 'Todos'}</td>
                    <td style={{ padding: '0.5rem' }}>
                      {DUE_RULE_OPTIONS.find((r) => r.value === o.due_rule_type)?.label}
                      {o.due_rule_type === 'fixed_day' ? ` (dia ${o.due_day})` : ''}
                    </td>
                    <td style={{ padding: '0.5rem' }}>{o.alert_days_before}</td>
                    <td style={{ padding: '0.5rem' }}>{o.active ? 'Ativo' : 'Inativo'}</td>
                    {canEdit && (
                      <td style={{ padding: '0.5rem' }}>
                        <Button variant="ghost" onClick={() => setEditing(o)}>
                          Editar
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
                {obligations.length === 0 && (
                  <tr>
                    <td colSpan={canEdit ? 8 : 7} style={{ padding: '1rem', textAlign: 'center', color: '#6b7280' }}>
                      Nenhuma obrigação cadastrada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <h2 style={{ fontSize: '1rem', color: 'var(--lc-navy)', marginTop: 0 }}>Controle de Entregas e Status de Alertas</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--lc-border)' }}>
                <th style={{ padding: '0.5rem' }}>Cód Reg</th>
                <th style={{ padding: '0.5rem' }}>Nome do Cliente</th>
                <th style={{ padding: '0.5rem' }}>Regime Tributário</th>
                <th style={{ padding: '0.5rem' }}>Obrigação / Rotina</th>
                <th style={{ padding: '0.5rem' }}>Competência</th>
                <th style={{ padding: '0.5rem' }}>Data Vencimento</th>
                <th style={{ padding: '0.5rem' }}>Data Prevista Envio</th>
                <th style={{ padding: '0.5rem' }}>Dias p/ Vencimento</th>
                <th style={{ padding: '0.5rem' }}>Status Alerta</th>
                <th style={{ padding: '0.5rem' }}>Data Conclusão</th>
                <th style={{ padding: '0.5rem' }}>Status Entrega</th>
                <th style={{ padding: '0.5rem' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {instances.map((i) => {
                const alerta = statusAlerta(i)
                return (
                  <tr key={i.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                    <td style={{ padding: '0.5rem' }}>{i.code}</td>
                    <td style={{ padding: '0.5rem' }}>{i.client?.name}</td>
                    <td style={{ padding: '0.5rem' }}>{i.client?.tax_regime ?? '—'}</td>
                    <td style={{ padding: '0.5rem' }}>{i.obligation?.name}</td>
                    <td style={{ padding: '0.5rem' }}>{competenciaLabel(i.due_date)}</td>
                    <td style={{ padding: '0.5rem' }}>{formatDateBR(i.due_date)}</td>
                    <td style={{ padding: '0.5rem' }}>{dataPrevistaEnvio(i.due_date, i.obligation?.client_notice_days ?? null)}</td>
                    <td style={{ padding: '0.5rem' }}>{daysUntilDue(i.due_date)}</td>
                    <td style={{ padding: '0.5rem', color: alerta.color, fontWeight: 600 }}>{alerta.label}</td>
                    <td style={{ padding: '0.5rem' }}>{i.completed_at ? formatDateBR(i.completed_at.slice(0, 10)) : '—'}</td>
                    <td style={{ padding: '0.5rem' }}>{i.status === 'concluida' ? 'CONCLUÍDO' : 'PENDENTE'}</td>
                    <td style={{ padding: '0.5rem', display: 'flex', gap: '0.4rem' }}>
                      {i.status !== 'concluida' && <Button onClick={() => handleComplete(i.id)}>Concluir</Button>}
                      <Button variant="ghost" onClick={() => setHistoryInstance(i)}>
                        Histórico
                      </Button>
                    </td>
                  </tr>
                )
              })}
              {instances.length === 0 && (
                <tr>
                  <td colSpan={12} style={{ padding: '1rem', textAlign: 'center', color: '#6b7280' }}>
                    Nenhuma obrigação gerada ainda. Elas aparecem aqui depois de rodar generate-obligation-instances
                    (ver README).
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {historyInstance && (
        <HistoryModal instance={historyInstance} onClose={() => setHistoryInstance(null)} />
      )}

      {editing && (
        <ObligationModal
          obligation={editing === 'new' ? null : editing}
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

function ObligationModal({
  obligation,
  onClose,
  onSaved,
}: {
  obligation: Obligation | null
  onClose: () => void
  onSaved: () => void
}) {
  const [obligationId, setObligationId] = useState<string | null>(obligation?.id ?? null)
  const [name, setName] = useState(obligation?.name ?? '')
  const [area, setArea] = useState(obligation?.area ?? AREA_OPTIONS[0])
  const [taxRegime, setTaxRegime] = useState(obligation?.tax_regime ?? '')
  const [dueRuleType, setDueRuleType] = useState(obligation?.due_rule_type ?? 'fixed_day')
  const [dueDay, setDueDay] = useState(obligation?.due_day ?? 10)
  const [alertDaysBefore, setAlertDaysBefore] = useState(obligation?.alert_days_before ?? 5)
  const [clientNoticeDays, setClientNoticeDays] = useState<number | null>(obligation?.client_notice_days ?? 5)
  const [active, setActive] = useState(obligation?.active ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSaveBase() {
    setSaving(true)
    setError(null)
    const input: ObligationInput = {
      name,
      area,
      tax_regime: (taxRegime || null) as ObligationInput['tax_regime'],
      due_rule_type: dueRuleType,
      due_day: dueRuleType === 'fixed_day' ? dueDay : null,
      alert_days_before: alertDaysBefore,
      client_notice_days: clientNoticeDays || null,
    }
    try {
      if (obligationId) {
        await updateObligation(obligationId, { ...input, active })
      } else {
        const id = await createObligation(input)
        setObligationId(id)
      }
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={obligation ? 'Editar obrigação' : 'Nova obrigação'} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <Label>Nome da Obrigação / Rotina</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>Área / Setor</Label>
          <Select value={area} onChange={(e) => setArea(e.target.value)}>
            {AREA_OPTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Regime Tributário</Label>
          <Select value={taxRegime ?? ''} onChange={(e) => setTaxRegime(e.target.value)}>
            <option value="">Todos os regimes</option>
            {TAX_REGIME_FILTER_OPTIONS.filter(Boolean).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Regra de Vencimento / Frequência</Label>
          <Select value={dueRuleType} onChange={(e) => setDueRuleType(e.target.value as typeof dueRuleType)}>
            {DUE_RULE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </Select>
        </div>
        {dueRuleType === 'fixed_day' && (
          <div>
            <Label>Dia do mês (1-31)</Label>
            <Input type="number" min={1} max={31} value={dueDay} onChange={(e) => setDueDay(Number(e.target.value))} />
          </div>
        )}
        <div>
          <Label>Dias de Antecedência do Alerta</Label>
          <Input
            type="number"
            min={0}
            value={alertDaysBefore}
            onChange={(e) => setAlertDaysBefore(Number(e.target.value))}
          />
        </div>
        <div>
          <Label>Prazo de Envio ao Cliente (dias antes, opcional)</Label>
          <Input
            type="number"
            min={0}
            value={clientNoticeDays ?? ''}
            onChange={(e) => setClientNoticeDays(e.target.value ? Number(e.target.value) : null)}
          />
        </div>
        {obligation && (
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}>
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Ativo
          </label>
        )}
        {error && <div style={{ color: 'var(--lc-danger)', fontSize: '0.85rem' }}>{error}</div>}
        <Button onClick={handleSaveBase} disabled={saving || !name}>
          {saving ? 'Salvando...' : obligationId ? 'Salvar alterações' : 'Criar obrigação'}
        </Button>

        {obligationId && (
          <>
            <hr style={{ border: 'none', borderTop: '1px solid var(--lc-border)', margin: '0.5rem 0' }} />
            <RecipientsSection obligationId={obligationId} />
            {dueRuleType === 'specific_date_per_client' && (
              <>
                <hr style={{ border: 'none', borderTop: '1px solid var(--lc-border)', margin: '0.5rem 0' }} />
                <ClientDatesSection obligationId={obligationId} />
              </>
            )}
          </>
        )}

        {obligationId && (
          <Button variant="secondary" onClick={onSaved}>
            Concluir edição
          </Button>
        )}
      </div>
    </Modal>
  )
}

function RecipientsSection({ obligationId }: { obligationId: string }) {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([fetchProfiles(), fetchRecipientIds(obligationId)]).then(([p, ids]) => {
      setProfiles(p)
      setSelected(ids)
    })
  }, [obligationId])

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]))
  }

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      await setRecipients(obligationId, selected)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <Label>Destinatários do alerta por e-mail</Label>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', maxHeight: 160, overflowY: 'auto' }}>
        {profiles.map((p) => (
          <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.88rem' }}>
            <input type="checkbox" checked={selected.includes(p.id)} onChange={() => toggle(p.id)} />
            {p.full_name} ({p.email})
          </label>
        ))}
        {profiles.length === 0 && <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Nenhum usuário cadastrado.</div>}
      </div>
      {error && <div style={{ color: 'var(--lc-danger)', fontSize: '0.85rem' }}>{error}</div>}
      <Button variant="ghost" onClick={handleSave} disabled={saving} style={{ marginTop: '0.5rem' }}>
        {saving ? 'Salvando...' : 'Salvar destinatários'}
      </Button>
    </div>
  )
}

function ClientDatesSection({ obligationId }: { obligationId: string }) {
  const [clients, setClients] = useState<Client[]>([])
  const [dates, setDates] = useState<ObligationClientDate[]>([])
  const [error, setError] = useState<string | null>(null)

  function load() {
    Promise.all([fetchClients(), fetchClientDates(obligationId)]).then(([c, d]) => {
      setClients(c.filter((cl) => cl.active))
      setDates(d)
    })
  }

  useEffect(load, [obligationId])

  async function handleChange(clientId: string, value: string) {
    setError(null)
    try {
      if (value) {
        await upsertClientDate(obligationId, clientId, value)
      } else {
        const existing = dates.find((d) => d.client_id === clientId)
        if (existing) await deleteClientDate(existing.id)
      }
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div>
      <Label>Data específica por cliente</Label>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: 200, overflowY: 'auto' }}>
        {clients.map((c) => {
          const existing = dates.find((d) => d.client_id === c.id)
          return (
            <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.85rem', flex: 1 }}>{c.name}</span>
              <Input
                type="date"
                style={{ width: 160 }}
                value={existing?.specific_date ?? ''}
                onChange={(e) => handleChange(c.id, e.target.value)}
              />
            </div>
          )
        })}
        {clients.length === 0 && <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Nenhum cliente ativo.</div>}
      </div>
      {error && <div style={{ color: 'var(--lc-danger)', fontSize: '0.85rem' }}>{error}</div>}
    </div>
  )
}

const ACTION_LABELS: Record<string, string> = {
  INSERT: 'Criado',
  UPDATE: 'Alterado',
  DELETE: 'Removido',
}

function formatFieldValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  return String(value)
}

function diffFields(oldData: Record<string, unknown> | null, newData: Record<string, unknown> | null) {
  if (!oldData || !newData) return []
  const keys = new Set([...Object.keys(oldData), ...Object.keys(newData)])
  const diffs: { field: string; from: unknown; to: unknown }[] = []
  for (const key of keys) {
    if (key === 'created_at') continue
    if (JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])) {
      diffs.push({ field: key, from: oldData[key], to: newData[key] })
    }
  }
  return diffs
}

function HistoryModal({ instance, onClose }: { instance: ObligationInstanceWithRelations; onClose: () => void }) {
  const [entries, setEntries] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchInstanceHistory(instance.id)
      .then(setEntries)
      .finally(() => setLoading(false))
  }, [instance.id])

  return (
    <Modal title={`Histórico — ${instance.code}`} onClose={onClose}>
      {loading ? (
        <div>Carregando...</div>
      ) : entries.length === 0 ? (
        <div style={{ color: '#6b7280', fontSize: '0.85rem' }}>Nenhum registro de auditoria encontrado.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem', maxHeight: 400, overflowY: 'auto' }}>
          {entries.map((entry) => (
            <div key={entry.id} style={{ borderBottom: '1px solid var(--lc-border)', paddingBottom: '0.6rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--lc-navy)' }}>
                {ACTION_LABELS[entry.action] ?? entry.action} — {new Date(entry.changed_at).toLocaleString('pt-BR')}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#6b7280', marginBottom: '0.3rem' }}>
                por {entry.changed_by_profile?.full_name ?? 'Sistema (geração automática)'}
              </div>
              {entry.action === 'UPDATE' &&
                diffFields(entry.old_data, entry.new_data).map((d) => (
                  <div key={d.field} style={{ fontSize: '0.8rem' }}>
                    <strong>{d.field}</strong>: {formatFieldValue(d.from)} → {formatFieldValue(d.to)}
                  </div>
                ))}
            </div>
          ))}
        </div>
      )}
    </Modal>
  )
}
