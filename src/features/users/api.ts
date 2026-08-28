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

export interface NewUserInput {
  email: string
  full_name: string
  password: string
  role: UserRole
}

export async function createUser(input: NewUserInput): Promise<void> {
  const { error } = await supabase.functions.invoke('admin-create-user', { body: input })
  if (!error) return

  // supabase-js não expõe o corpo JSON de erro da function em `error.message` —
  // ele fica em `error.context` (a Response bruta). Extrai a mensagem amigável de lá.
  const context = (error as { context?: Response }).context
  if (context) {
    let message: string | undefined
    try {
      const body = await context.json()
      message = body?.error
    } catch {
      // resposta não era JSON — usa o erro genérico abaixo
    }
    if (message) throw new Error(message)
  }
  throw error
}

export const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'admin_master', label: 'Administrador' },
  { value: 'gerencia', label: 'Gerência' },
  { value: 'usuario', label: 'Usuário' },
]
