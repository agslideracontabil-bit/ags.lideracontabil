import { useEffect, useMemo, useState } from 'react'
import { fetchBlockers, fetchTasks } from '../features/tasks/api'
import { fetchClients } from '../features/clients/api'
import { fetchPendingRequests } from '../features/approvals/api'
import { useAuth } from '../contexts/AuthContext'
import { useCompetence } from '../contexts/CompetenceContext'
import type { Client, TaskBlocker, TaskInstanceWithRelations, TaskStatus } from '../types/db'
import { formatDateBR, toISODate } from '../lib/date'
import { Card } from '../components/ui/Card'
import { Select } from '../components/ui/Input'
import { TaskStatusBadge } from '../components/ui/Badge'

interface Kpis {
  vencemEssaSemana: number
  atrasadas: number
  aprovacoesPendentes: number
  concluidasNoMes: number
}

function isOverdue(task: TaskInstanceWithRelations, todayISO: string): boolean {
  return task.status !== 'concluida' && task.due_date < todayISO
}

export function Dashboard() {
  const { role } = useAuth()
  const { competenceMonth, label: competenceLabel } = useCompetence()
  const [allTasks, setAllTasks] = useState<TaskInstanceWithRelations[]>([])
  const [pendingApprovals, setPendingApprovals] = useState(0)
  const [clients, setClients] = useState<Client[]>([])
  const [clientFilter, setClientFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [blockers, setBlockers] = useState<Record<string, TaskBlocker[]>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const canSeeApprovals = role === 'gerencia' || role === 'admin_master'

  useEffect(() => {
    fetchClients().then(setClients).catch(() => undefined)
  }, [])

  useEffect(() => {
    setLoading(true)
    setError(null)
    Promise.all([fetchTasks(), canSeeApprovals ? fetchPendingRequests() : Promise.resolve([])])
      .then(async ([tasks, requests]) => {
        setAllTasks(tasks)
        setPendingApprovals(requests.length)
        setBlockers(await fetchBlockers(tasks.map((t) => t.id)))
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }, [canSeeApprovals])

  const kpis = useMemo<Kpis>(() => {
    const todayISO = toISODate(new Date())
    const in7Days = toISODate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000))

    return {
      vencemEssaSemana: allTasks.filter(
        (t) => t.status !== 'concluida' && t.due_date >= todayISO && t.due_date <= in7Days,
      ).length,
      atrasadas: allTasks.filter((t) => isOverdue(t, todayISO)).length,
      aprovacoesPendentes: pendingApprovals,
      concluidasNoMes: allTasks.filter(
        (t) => t.status === 'concluida' && t.completed_at && t.completed_at.slice(0, 7) === competenceMonth.slice(0, 7),
      ).length,
    }
  }, [allTasks, pendingApprovals, competenceMonth])

  const filteredTasks = useMemo(() => {
    return allTasks
      .filter((t) => t.competence_month === competenceMonth)
      .filter((t) => !clientFilter || t.client_id === clientFilter)
      .filter((t) => !statusFilter || t.status === statusFilter)
  }, [allTasks, competenceMonth, clientFilter, statusFilter])

  const kpiCards: { label: string; value: number; color?: string }[] = [
    { label: 'Vencem essa semana', value: kpis.vencemEssaSemana },
    { label: 'Atrasadas', value: kpis.atrasadas, color: kpis.atrasadas > 0 ? 'var(--lc-danger)' : undefined },
    {
      label: 'Aprovações pendentes',
      value: kpis.aprovacoesPendentes,
      color: kpis.aprovacoesPendentes > 0 ? 'var(--lc-warning)' : undefined,
    },
    { label: 'Concluídas no mês', value: kpis.concluidasNoMes, color: 'var(--lc-success)' },
  ]

  return (
    <div>
      <h1 style={{ color: 'var(--lc-navy)', marginTop: 0 }}>Dashboard — {competenceLabel}</h1>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        {kpiCards.map((k) => (
          <Card key={k.label}>
            <div style={{ fontSize: '0.78rem', color: 'var(--lc-text-muted)' }}>{k.label}</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 500, color: k.color ?? 'var(--lc-text-dark)' }}>{k.value}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <Select value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} style={{ width: 220, maxWidth: '100%' }}>
          <option value="">Todos os clientes</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as TaskStatus | '')}
          style={{ width: 200, maxWidth: '100%' }}
        >
          <option value="">Todos os status</option>
          <option value="pendente">Pendente</option>
          <option value="em_andamento">Em andamento</option>
          <option value="atrasada">Atrasada</option>
          <option value="concluida">Concluída</option>
        </Select>
      </div>

      {error && <div style={{ color: 'var(--lc-danger)' }}>{error}</div>}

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
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((t) => (
                  <tr key={t.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                    <td style={{ padding: '0.5rem' }}>{t.client?.name}</td>
                    <td style={{ padding: '0.5rem' }}>{t.template?.name}</td>
                    <td style={{ padding: '0.5rem' }}>{formatDateBR(t.due_date)}</td>
                    <td style={{ padding: '0.5rem' }}>
                      <TaskStatusBadge status={t.status} blockers={blockers[t.id]} />
                    </td>
                  </tr>
                ))}
                {filteredTasks.length === 0 && (
                  <tr>
                    <td colSpan={4} style={{ padding: '1rem', textAlign: 'center', color: 'var(--lc-text-muted)' }}>
                      Nenhuma tarefa encontrada para os filtros selecionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
