import { useEffect, useState } from 'react'
import { fetchPendingRequests, reviewRequest } from '../features/approvals/api'
import type { DeadlineChangeRequestWithRelations } from '../types/db'
import { formatDateBR } from '../lib/date'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'

export function Approvals() {
  const [requests, setRequests] = useState<DeadlineChangeRequestWithRelations[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  function load() {
    setLoading(true)
    fetchPendingRequests()
      .then(setRequests)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  async function handleReview(id: string, approve: boolean) {
    setError(null)
    try {
      await reviewRequest(id, approve)
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <div>
      <h1 style={{ color: 'var(--lc-navy)', marginTop: 0 }}>Aprovações de troca de prazo</h1>

      {error && <div style={{ color: 'var(--lc-danger)', marginBottom: '1rem' }}>{error}</div>}

      <Card>
        {loading ? (
          <div>Carregando...</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--lc-border)' }}>
                  <th style={{ padding: '0.5rem' }}>Cliente</th>
                  <th style={{ padding: '0.5rem' }}>Serviço</th>
                  <th style={{ padding: '0.5rem' }}>Solicitante</th>
                  <th style={{ padding: '0.5rem' }}>Prazo atual</th>
                  <th style={{ padding: '0.5rem' }}>Novo prazo</th>
                  <th style={{ padding: '0.5rem' }}>Motivo</th>
                  <th style={{ padding: '0.5rem' }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id} style={{ borderBottom: '1px solid var(--lc-border)' }}>
                    <td style={{ padding: '0.5rem' }}>{r.task?.client?.name}</td>
                    <td style={{ padding: '0.5rem' }}>{r.task?.template?.name}</td>
                    <td style={{ padding: '0.5rem' }}>{r.requester?.full_name}</td>
                    <td style={{ padding: '0.5rem' }}>{formatDateBR(r.current_due_date)}</td>
                    <td style={{ padding: '0.5rem' }}>{formatDateBR(r.requested_due_date)}</td>
                    <td style={{ padding: '0.5rem', maxWidth: 220 }}>{r.reason ?? '—'}</td>
                    <td style={{ padding: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                      <Button onClick={() => handleReview(r.id, true)}>Aprovar</Button>
                      <Button variant="danger" onClick={() => handleReview(r.id, false)}>
                        Rejeitar
                      </Button>
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: '1rem', textAlign: 'center', color: '#6b7280' }}>
                      Nenhuma solicitação pendente.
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
