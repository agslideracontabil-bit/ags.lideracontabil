import { supabase } from '../../lib/supabaseClient'
import type { TaskInstanceWithRelations, TaskStatus } from '../../types/db'

export interface TaskFilters {
  clientId?: string
  status?: TaskStatus
  competenceMonth?: string
}

export async function fetchTasks(filters: TaskFilters = {}): Promise<TaskInstanceWithRelations[]> {
  let query = supabase
    .from('task_instances')
    .select(
      `*,
      client:clients(id, name),
      template:service_templates(id, name),
      assignee:profiles!task_instances_assigned_to_fkey(id, full_name)`,
    )
    .order('due_date', { ascending: true })

  if (filters.clientId) query = query.eq('client_id', filters.clientId)
  if (filters.status) query = query.eq('status', filters.status)
  if (filters.competenceMonth) query = query.eq('competence_month', filters.competenceMonth)

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as unknown as TaskInstanceWithRelations[]
}

export async function completeTask(taskInstanceId: string): Promise<void> {
  const { error } = await supabase.rpc('complete_task', { p_task_instance_id: taskInstanceId })
  if (error) throw error
}

export async function requestDeadlineChange(input: {
  taskInstanceId: string
  currentDueDate: string
  requestedDueDate: string
  reason: string
}): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado.')

  const { error } = await supabase.from('deadline_change_requests').insert({
    task_instance_id: input.taskInstanceId,
    requested_by: user.id,
    current_due_date: input.currentDueDate,
    requested_due_date: input.requestedDueDate,
    reason: input.reason || null,
  })
  if (error) throw error
}
