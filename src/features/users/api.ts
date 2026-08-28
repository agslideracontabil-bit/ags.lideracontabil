import { supabase } from '../../lib/supabaseClient'
import type { Profile, UserRole } from '../../types/db'

export async function fetchProfiles(): Promise<Profile[]> {
  const { data, error } = await supabase.from('profiles').select('*').order('full_name', { ascending: true })
  if (error) throw error
  return (data ?? []) as Profile[]
}

export async function updateProfile(
  id: string,
  input: Partial<Pick<Profile, 'role' | 'active' | 'full_name'>>,
): Promise<void> {
  const { error } = await supabase.from('profiles').update(input).eq('id', id)
  if (error) throw error
}

export const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'admin_master', label: 'Administrador' },
  { value: 'gerencia', label: 'Gerência' },
  { value: 'usuario', label: 'Usuário' },
]
