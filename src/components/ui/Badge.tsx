import type { TaskStatus, RequestStatus, TaskBlocker } from '../../types/db'

function competenceMonthShort(iso: string): string {
  const [year, month] = iso.split('-')
  return `${month}/${year}`
}

const taskStatusLabel: Record<TaskStatus, string> = {
  pendente: 'Pendente',
  em_andamento: 'Em andamento',
  concluida: 'Concluída',
  atrasada: 'Atrasada',
}

const taskStatusColor: Record<TaskStatus, string> = {
  pendente: '#6b7280',
  em_andamento: 'var(--lc-blue)',
  concluida: 'var(--lc-success)',
  atrasada: 'var(--lc-danger)',
}

const requestStatusLabel: Record<RequestStatus, string> = {
  pendente: 'Pendente',
  aprovado: 'Aprovado',
  rejeitado: 'Rejeitado',
}

const requestStatusColor: Record<RequestStatus, string> = {
  pendente: 'var(--lc-warning)',
  aprovado: 'var(--lc-success)',
  rejeitado: 'var(--lc-danger)',
}

function BaseBadge({ label, color }: { label: string; color: string }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '0.2rem 0.65rem',
        borderRadius: 999,
        fontSize: '0.78rem',
        fontWeight: 600,
        color: '#fff',
        background: color,
      }}
    >
      {label}
    </span>
  )
}

export function TaskStatusBadge({
  status,
  blockers,
  onClick,
}: {
  status: TaskStatus
  blockers?: TaskBlocker[]
  onClick?: () => void
}) {
  if (blockers && blockers.length > 0 && status !== 'concluida') {
    const title = blockers
      .map((b) => `${b.templateName} — ${b.clientName} (competência ${competenceMonthShort(b.competenceMonth)})`)
      .join('\n')
    return (
      <button
        type="button"
        onClick={onClick}
        title={title}
        style={{
          display: 'inline-block',
          padding: '0.2rem 0.65rem',
          borderRadius: 999,
          fontSize: '0.78rem',
          fontWeight: 600,
          color: '#fff',
          background: 'var(--lc-warning)',
          border: 'none',
          cursor: onClick ? 'pointer' : 'default',
        }}
      >
        Aguardando dependência
      </button>
    )
  }
  return <BaseBadge label={taskStatusLabel[status]} color={taskStatusColor[status]} />
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <BaseBadge label={requestStatusLabel[status]} color={requestStatusColor[status]} />
}
