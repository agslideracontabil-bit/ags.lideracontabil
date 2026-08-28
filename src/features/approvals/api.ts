import { supabase } from '../../lib/supabaseClient'
import type { DeadlineChangeRequestWithRelations } from '../../types/db'

export async function fetchPendingRequests(): Promise<DeadlineChangeRequestWithRelations[]> {
  const { data, error } = await supabase
    .from('deadline_change_requests')
    .select(
      `*,
      requester:profiles!deadline_change_requests_requested_by_fkey(id, full_name),
      task:task_instances(
        id, due_date,
        client:clients(id, name),
        template:service_templates(id, name)
      )`,
    )
    .eq('status', 'pendente')
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data ?? []) as unknown as DeadlineChangeRequestWithRelations[]
}

export async function reviewRequest(requestId: string, approve: boolean): Promise<void> {
  const { error } = await supabase.rpc('review_deadline_change_request', {
    p_request_id: requestId,
    p_approve: approve,
  })
  if (error) throw error
}
