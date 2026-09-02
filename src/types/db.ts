export type UserRole = 'admin_master' | 'gerencia' | 'usuario'

export type TaskStatus = 'pendente' | 'em_andamento' | 'concluida' | 'atrasada'

export type RequestStatus = 'pendente' | 'aprovado' | 'rejeitado'

export type TaxRegime = 'MEI' | 'Simples Nacional' | 'Lucro Presumido' | 'Lucro Real'

export interface Profile {
  id: string
  full_name: string
  email: string
  role: UserRole
  active: boolean
  created_at: string
}

export interface Client {
  id: string
  code: string
  name: string
  cnpj: string | null
  tax_regime: TaxRegime | null
  has_employees: boolean
  contact_name: string | null
  contact_email: string | null
  active: boolean
  created_at: string
}

export interface ServiceTemplate {
  id: string
  name: string
  description: string | null
  due_day: number
  depends_on_template_id: string | null
  depends_on_offset_months: number
  active: boolean
  created_at: string
}

export interface TaskInstance {
  id: string
  template_id: string
  client_id: string
  competence_month: string
  due_date: string
  status: TaskStatus
  assigned_to: string | null
  completed_at: string | null
  completed_by: string | null
  created_at: string
}

export interface TaskInstanceWithRelations extends TaskInstance {
  client: Pick<Client, 'id' | 'name'> | null
  template: Pick<ServiceTemplate, 'id' | 'name'> | null
  assignee: Pick<Profile, 'id' | 'full_name'> | null
}

export interface DeadlineChangeRequest {
  id: string
  task_instance_id: string
  requested_by: string
  current_due_date: string
  requested_due_date: string
  reason: string | null
  status: RequestStatus
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
}

export interface DeadlineChangeRequestWithRelations extends DeadlineChangeRequest {
  task: (Pick<TaskInstance, 'id' | 'due_date'> & {
    client: Pick<Client, 'id' | 'name'> | null
    template: Pick<ServiceTemplate, 'id' | 'name'> | null
  }) | null
  requester: Pick<Profile, 'id' | 'full_name'> | null
}
