import { useEffect, useState } from 'react'
import { completeTask, fetchBlockers, fetchTasks, requestDeadlineChange } from '../features/tasks/api'
import { fetchClients } from '../features/clients/api'
import type { Client, TaskBlocker, TaskInstanceWithRelations, TaskStatus } from '../types/db'
import { formatDateBR } from '../lib/date'
import { useCompetence } from '../contexts/CompetenceContext'
import { Card } from '../components/ui/Card'
import { Select, Input, Label, Textarea } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { TaskStatusBadge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'pendente', label: 'Pendente' },
  { value: 'em_andamento', label: 'Em andamento' },
  { value: 'atrasada', label: 'Atrasada' },
  { value: 'concluida', label: 'Concluída' },
]

export function Tasks() {
  const { competenceMonth, label: competenceLabel } = useCompetence()
  const [tasks, setTasks] = useState<TaskInstanceWithRelations[]>([])
  const [blockers, setBlockers] = useState<Record<string, TaskBlocker[]>>({})
  const [clients, setClients] = useState<Client[]>([])
  const [clientFilter, setClientFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [monthFilter, setMonthFilter] = useState<'' | 'current'>('')
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState<string | null>(null)
  const [requestModalTask, setRequestModalTask] = useState<TaskInstanceWithRelations | null>(null)
  const [blockerModalTask, setBlockerModalTask] = useState<TaskInstanceWithRelations | null>(null)

  async function load() {
    setLoading(true)
    try {
      const data = await fetchTasks({
        clientId: clientFilter || undefined,
        status: (statusFilter as TaskStatus) || undefined,
        competenceMonth: monthFilter === 'current' ? competenceMonth : undefined,
      })
      setTasks(data)
      setBlockers(await fetchBlockers(data.map((t) => t.id)))
    } catch (err) {
      setActionError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchClients().then(setClients).catch(() => undefined)
  }, [])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientFilter, statusFilter, monthFilter, competenceMonth])

  async function handleComplete(task: TaskInstanceWithRelations) {
    setActionError(null)
    try {
      await completeTask(task.id)
      await load()
    } catch (err) {
      setActionError(
        (err as Error).message.includes('dependência')
          ? (err as Error).message
          : 'Não foi possível concluir a tarefa: ' + (err as Error).message,
      )
    }
  }

  return (
    <div>
      <h1 style={{ color: 'var(--lc-navy)', marginTop: 0 }}>Tarefas</h1>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <Select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} style={{ width: 220, maxWidth: '100%' }}>
          <option value="">Todos os clientes</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 200, maxWidth: '100%' }}>
          <option value="">Todos os status</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        <Select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value as '' | 'current')}
          style={{ width: 200, maxWidth: '100%' }}
        >
          <option value="">Todos os meses</option>
          <option value="current">{competenceLabel}</option>
        </Select>
      </div>

      {actionError && (
        <div style={{ color: 'var(--lc-danger)', marginBottom: '1rem' }}>{actionError}</div>
      )}

      <Card>
        {loading ? (
          <div>Carregando tarefas...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--lc-border)' }}>
                  <th style={{ padding: '0.5rem' }}>Cliente</th>
                  <th style={{ padding: '0.5rem' }}>Serviço</th>
                  <th style={{ padding: '0.5rem' }}>Vencimento</th>
                  <th style={{ padding: '0.5rem' }}>Status</th>
                  <th style={{ padding: '0.5rem' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                    <td style={{ padding: '0.5rem' }}>{t.client?.name}</td>
                    <td style={{ padding: '0.5rem' }}>{t.template?.name}</td>
                    <td style={{ padding: '0.5rem' }}>{formatDateBR(t.due_date)}</td>
                    <td style={{ padding: '0.5rem' }}>
                      <TaskStatusBadge
                        status={t.status}
                        blockers={blockers[t.id]}
                        onClick={() => setBlockerModalTask(t)}
                      />
                    </td>
                    <td style={{ padding: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <Button
                        variant="primary"
                        disabled={t.status === 'concluida'}
                        onClick={() => handleComplete(t)}
                      >
                        Concluir
                      </Button>
                      <Button variant="ghost" onClick={() => setRequestModalTask(t)}>
                        Solicitar troca de prazo
                      </Button>
                    </td>
                  </tr>
                ))}
                {tasks.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ padding: '1rem', textAlign: 'center', color: '#6b7280' }}>
                      Nenhuma tarefa encontrada para os filtros selecionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {requestModalTask && (
        <DeadlineChangeModal
          task={requestModalTask}
          onClose={() => setRequestModalTask(null)}
          onSubmitted={() => {
            setRequestModalTask(null)
            load()
          }}
        />
      )}

      {blockerModalTask && (
        <BlockerModal
          task={blockerModalTask}
          blockers={blockers[blockerModalTask.id] ?? []}
          onClose={() => setBlockerModalTask(null)}
        />
      )}
    </div>
  )
}

function BlockerModal({
  task,
  blockers,
  onClose,
}: {
  task: TaskInstanceWithRelations
  blockers: TaskBlocker[]
  onClose: () => void
}) {
  return (
    <Modal title="Aguardando dependência" onClose={onClose}>
      <div style={{ fontSize: '0.85rem', color: '#6b7280', marginBottom: '0.75rem' }}>
        {task.client?.name} — {task.template?.name} só pode ser concluída depois d{blockers.length > 1 ? 'as' : 'a'}:
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {blockers.map((b, idx) => {
          const [year, month] = b.competenceMonth.split('-')
          return (
            <div key={idx} style={{ border: '1px solid var(--lc-border)', borderRadius: 'var(--lc-radius-sm)', padding: '0.6rem 0.75rem' }}>
              <div style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--lc-navy)' }}>{b.templateName}</div>
              <div style={{ fontSize: '0.82rem', color: '#6b7280' }}>
                {b.clientName} — competência {month}/{year}
              </div>
            </div>
          )
        })}
        {blockers.length === 0 && (
          <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
            Não foi possível carregar os detalhes (você pode não ter permissão para ver a tarefa que bloqueia esta).
          </div>
        )}
      </div>
    </Modal>
  )
}

function DeadlineChangeModal({
  task,
  onClose,
  onSubmitted,
}: {
  task: TaskInstanceWithRelations
  onClose: () => void
  onSubmitted: () => void
}) {
  const [newDate, setNewDate] = useState(task.due_date)
  const [reason, setReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    setSubmitting(true)
    setError(null)
    try {
      await requestDeadlineChange({
        taskInstanceId: task.id,
        currentDueDate: task.due_date,
        requestedDueDate: newDate,
        reason,
      })
      onSubmitted()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal title="Solicitar troca de prazo" onClose={onClose}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
        <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
          {task.client?.name} — {task.template?.name} (vencimento atual: {formatDateBR(task.due_date)})
        </div>
        <div>
          <Label>Novo prazo</Label>
          <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
        </div>
        <div>
          <Label>Motivo</Label>
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        {error && <div style={{ color: 'var(--lc-danger)', fontSize: '0.85rem' }}>{error}</div>}
        <Button onClick={handleSubmit} disabled={submitting}>
          {submitting ? 'Enviando...' : 'Enviar solicitação'}
        </Button>
      </div>
    </Modal>
  )
}
