import { useEffect, useMemo, useState } from 'react'
import { fetchTasks } from '../features/tasks/api'
import { fetchClients } from '../features/clients/api'
import type { Client, TaskInstanceWithRelations, TaskStatus } from '../types/db'
import { currentMonthISO, formatDateBR } from '../lib/date'
import { Card } from '../components/ui/Card'
import { Select } from '../components/ui/Input'
import { TaskStatusBadge } from '../components/ui/Badge'

const STATUS_COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'pendente', label: 'Pendentes' },
  { status: 'em_andamento', label: 'Em andamento' },
  { status: 'atrasada', label: 'Atrasadas' },
  { status: 'concluida', label: 'Concluídas' },
]

export function Dashboard() {
  const [tasks, setTasks] = useState<TaskInstanceWithRelations[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [clientFilter, setClientFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const competenceMonth = currentMonthISO()

  useEffect(() => {
    fetchClients().then(setClients).catch(() => undefined)
  }, [])

  useEffect(() => {
    setLoading(true)
    setError(null)
    fetchTasks({
      competenceMonth,
      clientId: clientFilter || undefined,
      status: (statusFilter as TaskStatus) || undefined,
    })
      .then(setTasks)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [clientFilter, statusFilter, competenceMonth])

  const counts = useMemo(() => {
    const map: Record<TaskStatus, number> = { pendente: 0, em_andamento: 0, concluida: 0, atrasada: 0 }
    for (const t of tasks) map[t.status]++
    return map
  }, [tasks])

  return (
    <div>
      <h1 style={{ color: 'var(--lc-navy)', marginTop: 0 }}>Dashboard — {formatDateBR(competenceMonth)}</h1>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem' }}>
        <Select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} style={{ width: 220 }}>
          <option value="">Todos os clientes</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 200 }}>
          <option value="">Todos os status</option>
          {STATUS_COLUMNS.map((s) => (
            <option key={s.status} value={s.status}>
              {s.label}
            </option>
          ))}
        </Select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
        {STATUS_COLUMNS.map((s) => (
          <Card key={s.status}>
            <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{s.label}</div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--lc-navy)' }}>{counts[s.status]}</div>
          </Card>
        ))}
      </div>

      {error && <div style={{ color: 'var(--lc-danger)' }}>{error}</div>}

      <Card>
        {loading ? (
          <div>Carregando tarefas...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--lc-border)' }}>
                <th style={{ padding: '0.5rem' }}>Cliente</th>
                <th style={{ padding: '0.5rem' }}>Serviço</th>
                <th style={{ padding: '0.5rem' }}>Vencimento</th>
                <th style={{ padding: '0.5rem' }}>Responsável</th>
                <th style={{ padding: '0.5rem' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                  <td style={{ padding: '0.5rem' }}>{t.client?.name}</td>
                  <td style={{ padding: '0.5rem' }}>{t.template?.name}</td>
                  <td style={{ padding: '0.5rem' }}>{formatDateBR(t.due_date)}</td>
                  <td style={{ padding: '0.5rem' }}>{t.assignee?.full_name ?? '—'}</td>
                  <td style={{ padding: '0.5rem' }}>
                    <TaskStatusBadge status={t.status} />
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
        )}
      </Card>
    </div>
  )
}
