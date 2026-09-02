import { useEffect, useState } from 'react'
import { createTemplate, fetchTemplates, updateTemplate, type TemplateInput } from '../features/templates/api'
import type { ServiceTemplate } from '../types/db'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Input, Label, Select, Textarea } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'

export function Templates() {
  const [templates, setTemplates] = useState<ServiceTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<ServiceTemplate | 'new' | null>(null)

  function load() {
    setLoading(true)
    fetchTemplates()
      .then(setTemplates)
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  function templateName(id: string | null) {
    return templates.find((t) => t.id === id)?.name ?? '—'
  }

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ color: 'var(--lc-navy)' }}>Templates de Serviço</h1>
        <Button onClick={() => setEditing('new')}>Novo template</Button>
      </div>

      <Card>
        {loading ? (
          <div>Carregando...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--lc-border)' }}>
                  <th style={{ padding: '0.5rem' }}>Nome</th>
                  <th style={{ padding: '0.5rem' }}>Dia de vencimento</th>
                  <th style={{ padding: '0.5rem' }}>Depende de</th>
                  <th style={{ padding: '0.5rem' }}>Status</th>
                  <th style={{ padding: '0.5rem' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {templates.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                    <td style={{ padding: '0.5rem' }}>{t.name}</td>
                    <td style={{ padding: '0.5rem' }}>{t.due_day}</td>
                    <td style={{ padding: '0.5rem' }}>
                      {t.depends_on_template_id
                        ? `${templateName(t.depends_on_template_id)} (−${t.depends_on_offset_months} mês(es))`
                        : '—'}
                    </td>
                    <td style={{ padding: '0.5rem' }}>{t.active ? 'Ativo' : 'Inativo'}</td>
                    <td style={{ padding: '0.5rem' }}>
                      <Button variant="ghost" onClick={() => setEditing(t)}>
                        Editar
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {editing && (
        <TemplateModal
          template={editing === 'new' ? null : editing}
          allTemplates={templates}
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

function TemplateModal({
  template,
  allTemplates,
  onClose,
  onSaved,
}: {
  template: ServiceTemplate | null
  allTemplates: ServiceTemplate[]
  onClose: () => void
  onSaved: () => void
}) {
  const [name, setName] = useState(template?.name ?? '')
  const [description, setDescription] = useState(template?.description ?? '')
  const [dueDay, setDueDay] = useState(template?.due_day ?? 10)
  const [dependsOn, setDependsOn] = useState(template?.depends_on_template_id ?? '')
  const [offsetMonths, setOffsetMonths] = useState(template?.depends_on_offset_months ?? 0)
  const [active, setActive] = useState(template?.active ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSave() {
    setSaving(true)
    setError(null)
    const input: TemplateInput = {
      name,
      description: description || null,
      due_day: dueDay,
      depends_on_template_id: dependsOn || null,
      depends_on_offset_months: dependsOn ? offsetMonths : 0,
    }
    try {
      if (template) {
        await updateTemplate(template.id, { ...input, active })
      } else {
        await createTemplate(input)
      }
      onSaved()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={template ? 'Editar template' : 'Novo template'} onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div>
          <Label>Nome</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <Label>Descrição</Label>
          <Textarea rows={2} value={description ?? ''} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div>
          <Label>Dia de vencimento (1-31)</Label>
          <Input
            type="number"
            min={1}
            max={31}
            value={dueDay}
            onChange={(e) => setDueDay(Number(e.target.value))}
          />
        </div>
        <div>
          <Label>Depende do template</Label>
          <Select value={dependsOn} onChange={(e) => setDependsOn(e.target.value)}>
            <option value="">Nenhuma dependência</option>
            {allTemplates
              .filter((t) => t.id !== template?.id)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </Select>
        </div>
        {dependsOn && (
          <div>
            <Label>Defasagem em meses (mês de origem = competência − N meses)</Label>
            <Input
              type="number"
              min={0}
              value={offsetMonths}
              onChange={(e) => setOffsetMonths(Number(e.target.value))}
            />
          </div>
        )}
        {template && (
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
