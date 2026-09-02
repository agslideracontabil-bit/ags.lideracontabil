import { supabase } from '../../lib/supabaseClient'
import type {
  AuditLogEntry,
  DueRuleType,
  Obligation,
  ObligationClientDate,
  ObligationInstanceWithRelations,
  TaxRegime,
} from '../../types/db'

export const AREA_OPTIONS = ['Fiscal', 'Contábil', 'DP / Social', 'Geral']

export const DUE_RULE_OPTIONS: { value: DueRuleType; label: string }[] = [
  { value: 'fixed_day', label: 'Dia fixo do mês' },
  { value: 'last_business_day', label: 'Último dia útil do mês' },
  { value: 'specific_date_per_client', label: 'Data específica por cliente' },
]

export async function fetchObligations(): Promise<Obligation[]> {
  const { data, error } = await supabase.from('obligations').select('*').order('name', { ascending: true })
  if (error) throw error
  return (data ?? []) as Obligation[]
}

export type ObligationInput = Pick<
  Obligation,
  'name' | 'area' | 'tax_regime' | 'due_rule_type' | 'due_day' | 'alert_days_before' | 'client_notice_days'
>

export async function createObligation(input: ObligationInput): Promise<string> {
  const { data, error } = await supabase.from('obligations').insert(input).select('id').single()
  if (error) throw error
  return (data as { id: string }).id
}

export async function updateObligation(id: string, input: Partial<ObligationInput & { active: boolean }>): Promise<void> {
  const { error } = await supabase.from('obligations').update(input).eq('id', id)
  if (error) throw error
}

export async function fetchRecipientIds(obligationId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('obligation_recipients')
    .select('profile_id')
    .eq('obligation_id', obligationId)
  if (error) throw error
  return (data ?? []).map((r) => r.profile_id as string)
}

export async function setRecipients(obligationId: string, profileIds: string[]): Promise<void> {
  const { error: deleteError } = await supabase
    .from('obligation_recipients')
    .delete()
    .eq('obligation_id', obligationId)
  if (deleteError) throw deleteError

  if (profileIds.length === 0) return

  const { error: insertError } = await supabase
    .from('obligation_recipients')
    .insert(profileIds.map((profile_id) => ({ obligation_id: obligationId, profile_id })))
  if (insertError) throw insertError
}

export async function fetchClientDates(obligationId: string): Promise<ObligationClientDate[]> {
  const { data, error } = await supabase
    .from('obligation_client_dates')
    .select('*')
    .eq('obligation_id', obligationId)
  if (error) throw error
  return (data ?? []) as ObligationClientDate[]
}

export async function upsertClientDate(obligationId: string, clientId: string, specificDate: string): Promise<void> {
  const { error } = await supabase
    .from('obligation_client_dates')
    .upsert({ obligation_id: obligationId, client_id: clientId, specific_date: specificDate }, { onConflict: 'obligation_id,client_id' })
  if (error) throw error
}

export async function deleteClientDate(id: string): Promise<void> {
  const { error } = await supabase.from('obligation_client_dates').delete().eq('id', id)
  if (error) throw error
}

export async function fetchInstances(): Promise<ObligationInstanceWithRelations[]> {
  const { data, error } = await supabase
    .from('obligation_instances')
    .select(
      `*,
      obligation:obligations(id, code, name, alert_days_before, client_notice_days),
      client:clients(id, name, tax_regime)`,
    )
    .order('due_date', { ascending: true })
  if (error) throw error
  return (data ?? []) as unknown as ObligationInstanceWithRelations[]
}

export async function fetchInstanceHistory(instanceId: string): Promise<AuditLogEntry[]> {
  const { data, error } = await supabase
    .from('audit_log')
    .select('*, changed_by_profile:profiles(full_name)')
    .eq('table_name', 'obligation_instances')
    .eq('record_id', instanceId)
    .order('changed_at', { ascending: false })
  if (error) throw error
  return (data ?? []) as unknown as AuditLogEntry[]
}

export async function completeInstance(id: string): Promise<void> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) throw new Error('Usuário não autenticado.')

  const { error } = await supabase
    .from('obligation_instances')
    .update({ status: 'concluida', completed_at: new Date().toISOString(), completed_by: user.id })
    .eq('id', id)
  if (error) throw error
}

export const TAX_REGIME_FILTER_OPTIONS: (TaxRegime | '')[] = [
  '',
  'MEI',
  'Simples Nacional',
  'Lucro Presumido',
  'Lucro Real',
]
