import { supabase } from '../../lib/supabaseClient'
import type { TaskBlocker, TaskInstanceWithRelations, TaskStatus } from '../../types/db'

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

// Para cada tarefa em taskInstanceIds, retorna a lista de dependências ainda não
// concluídas que a bloqueiam (vazio/ausente = sem bloqueio). Se a tarefa que bloqueia
// não for visível para o usuário atual (RLS — ex: atribuída a outra pessoa), ela é
// omitida aqui; o RPC complete_task continua sendo a fonte de verdade da checagem.
export async function fetchBlockers(taskInstanceIds: string[]): Promise<Record<string, TaskBlocker[]>> {
  if (taskInstanceIds.length === 0) return {}

  const { data, error } = await supabase
    .from('task_dependencies')
    .select(
      `task_instance_id,
      depends_on:task_instances!task_dependencies_depends_on_task_instance_id_fkey(
        status, competence_month,
        template:service_templates(name),
        client:clients(name)
      )`,
    )
    .in('task_instance_id', taskInstanceIds)

  if (error) throw error

  const map: Record<string, TaskBlocker[]> = {}
  for (const row of (data ?? []) as unknown as {
    task_instance_id: string
    depends_on: {
      status: TaskStatus
      competence_month: string
      template: { name: string } | null
      client: { name: string } | null
    } | null
  }[]) {
    if (!row.depends_on || row.depends_on.status === 'concluida') continue
    const list = map[row.task_instance_id] ?? []
    list.push({
      templateName: row.depends_on.template?.name ?? 'Serviço',
      clientName: row.depends_on.client?.name ?? '—',
      competenceMonth: row.depends_on.competence_month,
    })
    map[row.task_instance_id] = list
  }
  return map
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
