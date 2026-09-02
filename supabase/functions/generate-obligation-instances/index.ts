// Supabase Edge Function: generate-obligation-instances
//
// Roda diariamente (ver README). Para obrigações mensais (fixed_day /
// last_business_day), garante que exista a obligation_instance do mês corrente
// para cada cliente ativo que se encaixa no regime tributário da obrigação.
// Para obrigações do tipo specific_date_per_client, garante uma instância para
// cada data cadastrada em obligation_client_dates.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

interface Obligation {
  id: string
  tax_regime: string | null
  due_rule_type: 'fixed_day' | 'last_business_day' | 'specific_date_per_client'
  due_day: number | null
}

interface Client {
  id: string
  tax_regime: string | null
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function firstDayOfCurrentMonthUTC(): Date {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
}

function fixedDayDueDate(competenceMonth: Date, dueDay: number): string {
  const year = competenceMonth.getUTCFullYear()
  const month = competenceMonth.getUTCMonth()
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const day = Math.min(dueDay, lastDayOfMonth)
  return toISODate(new Date(Date.UTC(year, month, day)))
}

function lastBusinessDayDueDate(competenceMonth: Date): string {
  const year = competenceMonth.getUTCFullYear()
  const month = competenceMonth.getUTCMonth()
  const date = new Date(Date.UTC(year, month + 1, 0))
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() - 1)
  }
  return toISODate(date)
}

Deno.serve(async () => {
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)
  const competenceMonth = firstDayOfCurrentMonthUTC()

  const { data: obligations, error: obligationsError } = await supabase
    .from('obligations')
    .select('id, tax_regime, due_rule_type, due_day')
    .eq('active', true)

  if (obligationsError) throw obligationsError

  const { data: clients, error: clientsError } = await supabase
    .from('clients')
    .select('id, tax_regime')
    .eq('active', true)

  if (clientsError) throw clientsError

  let created = 0

  for (const obligation of (obligations ?? []) as Obligation[]) {
    if (obligation.due_rule_type === 'specific_date_per_client') {
      const { data: clientDates, error: clientDatesError } = await supabase
        .from('obligation_client_dates')
        .select('client_id, specific_date')
        .eq('obligation_id', obligation.id)

      if (clientDatesError) throw clientDatesError

      for (const cd of clientDates ?? []) {
        const { data: existing, error: existingError } = await supabase
          .from('obligation_instances')
          .select('id')
          .eq('obligation_id', obligation.id)
          .eq('client_id', cd.client_id)
          .eq('due_date', cd.specific_date)
          .maybeSingle()

        if (existingError) throw existingError
        if (existing) continue

        const { error: insertError } = await supabase.from('obligation_instances').insert({
          obligation_id: obligation.id,
          client_id: cd.client_id,
          due_date: cd.specific_date,
        })
        if (insertError) throw insertError
        created++
      }
      continue
    }

    const targetClients = ((clients ?? []) as Client[]).filter(
      (c) => !obligation.tax_regime || c.tax_regime === obligation.tax_regime,
    )

    const dueDate =
      obligation.due_rule_type === 'fixed_day'
        ? fixedDayDueDate(competenceMonth, obligation.due_day ?? 1)
        : lastBusinessDayDueDate(competenceMonth)

    for (const client of targetClients) {
      const { data: existing, error: existingError } = await supabase
        .from('obligation_instances')
        .select('id')
        .eq('obligation_id', obligation.id)
        .eq('client_id', client.id)
        .eq('due_date', dueDate)
        .maybeSingle()

      if (existingError) throw existingError
      if (existing) continue

      const { error: insertError } = await supabase.from('obligation_instances').insert({
        obligation_id: obligation.id,
        client_id: client.id,
        due_date: dueDate,
      })
      if (insertError) throw insertError
      created++
    }
  }

  return new Response(JSON.stringify({ competence_month: toISODate(competenceMonth), instances_created: created }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
