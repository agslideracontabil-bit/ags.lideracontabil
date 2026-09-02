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

export interface TaskBlocker {
  templateName: string
  clientName: string
  competenceMonth: string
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

export type DueRuleType = 'fixed_day' | 'last_business_day' | 'specific_date_per_client'

export interface Obligation {
  id: string
  code: string
  name: string
  area: string
  tax_regime: TaxRegime | null
  due_rule_type: DueRuleType
  due_day: number | null
  alert_days_before: number
  client_notice_days: number | null
  active: boolean
  created_at: string
}

export interface ObligationClientDate {
  id: string
  obligation_id: string
  client_id: string
  specific_date: string
}

export interface ObligationInstance {
  id: string
  code: string
  obligation_id: string
  client_id: string
  due_date: string
  status: TaskStatus
  completed_at: string | null
  completed_by: string | null
  last_alert_sent_on: string | null
  created_at: string
}

export interface ObligationInstanceWithRelations extends ObligationInstance {
  obligation: Pick<Obligation, 'id' | 'code' | 'name' | 'alert_days_before' | 'client_notice_days'> | null
  client: Pick<Client, 'id' | 'name' | 'tax_regime'> | null
}

export interface AuditLogEntry {
  id: number
  table_name: string
  record_id: string
  action: string
  changed_by: string | null
  changed_at: string
  old_data: Record<string, unknown> | null
  new_data: Record<string, unknown> | null
  changed_by_profile: Pick<Profile, 'full_name'> | null
}
