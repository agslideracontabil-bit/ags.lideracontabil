// Supabase Edge Function: admin-create-user
//
// Cria um novo usuário (Auth + profiles) a partir da tela "Usuários".
// Só admin_master pode executar — a checagem de papel é feita aqui no servidor,
// usando o JWT de quem chamou; a criação em si usa a service_role key,
// que nunca é exposta ao front-end.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

interface CreateUserPayload {
  email: string
  full_name: string
  password: string
  role: 'admin_master' | 'gerencia' | 'usuario'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return jsonResponse({ error: 'Não autenticado.' }, 401)
  }

  // Cliente "no contexto do chamador": usado só para identificar quem está
  // chamando e checar o papel dele via RLS (não tem privilégios elevados).
  const callerClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  })

  const {
    data: { user: caller },
  } = await callerClient.auth.getUser()

  if (!caller) {
    return jsonResponse({ error: 'Não autenticado.' }, 401)
  }

  const { data: callerProfile, error: callerProfileError } = await callerClient
    .from('profiles')
    .select('role')
    .eq('id', caller.id)
    .single()

  if (callerProfileError || callerProfile?.role !== 'admin_master') {
    return jsonResponse({ error: 'Apenas administradores podem cadastrar usuários.' }, 403)
  }

  let payload: CreateUserPayload
  try {
    payload = await req.json()
  } catch {
    return jsonResponse({ error: 'Corpo da requisição inválido.' }, 400)
  }

  const { email, full_name, password, role } = payload

  if (!email || !full_name || !password || !role) {
    return jsonResponse({ error: 'email, full_name, password e role são obrigatórios.' }, 400)
  }

  if (password.length < 6) {
    return jsonResponse({ error: 'A senha deve ter pelo menos 6 caracteres.' }, 400)
  }

  // Cliente com privilégios de administrador (service_role), usado só a partir
  // daqui, já com o papel do chamador validado acima.
  const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (createError || !created.user) {
    return jsonResponse({ error: createError?.message ?? 'Falha ao criar usuário.' }, 400)
  }

  const { error: profileError } = await adminClient.from('profiles').insert({
    id: created.user.id,
    full_name,
    email,
    role,
  })

  if (profileError) {
    // Reverte o usuário de auth criado para não deixar um cadastro órfão.
    await adminClient.auth.admin.deleteUser(created.user.id)
    return jsonResponse({ error: profileError.message }, 400)
  }

  return jsonResponse({ id: created.user.id })
})
