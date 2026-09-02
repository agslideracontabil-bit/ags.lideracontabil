import { supabase } from '../../lib/supabaseClient'
import type { Client, TaxRegime } from '../../types/db'

export async function fetchClients(): Promise<Client[]> {
  const { data, error } = await supabase.from('clients').select('*').order('name', { ascending: true })
  if (error) throw error
  return (data ?? []) as Client[]
}

export type ClientInput = Pick<
  Client,
  'name' | 'cnpj' | 'tax_regime' | 'has_employees' | 'contact_name' | 'contact_email'
>

export async function createClient(input: ClientInput): Promise<void> {
  const { error } = await supabase.from('clients').insert(input)
  if (error) throw error
}

export async function updateClient(id: string, input: Partial<ClientInput & { active: boolean }>): Promise<void> {
  const { error } = await supabase.from('clients').update(input).eq('id', id)
  if (error) throw error
}

export const TAX_REGIME_OPTIONS: TaxRegime[] = ['MEI', 'Simples Nacional', 'Lucro Presumido', 'Lucro Real']
