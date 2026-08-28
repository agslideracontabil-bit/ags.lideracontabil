import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

if (!isSupabaseConfigured) {
  console.error(
    'Variáveis VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY ausentes. Configure o arquivo .env (veja .env.example) ou as env vars do projeto na Vercel.',
  )
}

// Usa valores placeholder quando não configurado para evitar que o createClient lance
// exceção no carregamento do módulo (o que derrubaria a aplicação inteira antes de o
// React conseguir renderizar uma mensagem de erro amigável). Ver isSupabaseConfigured.
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
)
