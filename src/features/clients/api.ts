import { supabase } from '../../lib/supabaseClient'
import type { Client } from '../../types/db'

export async function fetchClients(): Promise<Client[]> {
  const { data, error } = await supabase.from('clients').select('*').order('name', { ascending: true })
  if (error) throw error
  return (data ?? []) as Client[]
}

export async function createClient(input: Pick<Client, 'name' | 'cnpj'>): Promise<void> {
  const { error } = await supabase.from('clients').insert({ name: input.name, cnpj: input.cnpj || null })
  if (error) throw error
}

export async function updateClient(
  id: string,
  input: Partial<Pick<Client, 'name' | 'cnpj' | 'active'>>,
): Promise<void> {
  const { error } = await supabase.from('clients').update(input).eq('id', id)
  if (error) throw error
}
