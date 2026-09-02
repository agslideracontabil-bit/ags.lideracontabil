// Supabase Edge Function: send-obligation-alerts
//
// Roda diariamente (ver README). Verifica quais obligation_instances estão
// "quase vencendo" (dentro da janela alert_days_before) ou "vencidas", e envia
// UM e-mail de resumo por destinatário (não um e-mail por obrigação), com um
// intervalo entre o envio de cada destinatário — reduz o volume de e-mails e
// evita que o Gmail sinalize a conta como enviando spam.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'
import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const GMAIL_USER = Deno.env.get('GMAIL_USER')!
const GMAIL_APP_PASSWORD = Deno.env.get('GMAIL_APP_PASSWORD')!

const DELAY_BETWEEN_EMAILS_MS = 3000

interface InstanceRow {
  id: string
  due_date: string
  obligation: { id: string; name: string; alert_days_before: number } | null
  client: { id: string; name: string } | null
}

interface AlertItem {
  obligationName: string
  clientName: string
  dueDate: string
  statusLabel: string
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

function daysUntil(dueDateISO: string): number {
  const due = new Date(`${dueDateISO}T00:00:00Z`).getTime()
  const today = new Date(`${todayISO()}T00:00:00Z`).getTime()
  return Math.round((due - today) / (1000 * 60 * 60 * 24))
}

function formatDateBR(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

Deno.serve(async () => {
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)
  const today = todayISO()

  const { data: instances, error } = await supabase
    .from('obligation_instances')
    .select(
      `id, due_date, last_alert_sent_on,
      obligation:obligations(id, name, alert_days_before),
      client:clients(id, name)`,
    )
    .neq('status', 'concluida')

  if (error) throw error

  const pending = ((instances ?? []) as unknown as (InstanceRow & { last_alert_sent_on: string | null })[]).filter(
    (row) => {
      if (!row.obligation) return false
      if (row.last_alert_sent_on === today) return false
      return daysUntil(row.due_date) <= row.obligation.alert_days_before
    },
  )

  if (pending.length === 0) {
    return new Response(JSON.stringify({ alerted_instances: 0, emails_sent: 0 }), {
      headers: { 'Content-Type': 'application/json' },
    })
  }

  const recipientMap = new Map<string, AlertItem[]>()

  for (const row of pending) {
    const { data: recipients, error: recipientsError } = await supabase
      .from('obligation_recipients')
      .select('profile:profiles(email, full_name)')
      .eq('obligation_id', row.obligation!.id)

    if (recipientsError) throw recipientsError

    const remaining = daysUntil(row.due_date)
    const item: AlertItem = {
      obligationName: row.obligation!.name,
      clientName: row.client?.name ?? '—',
      dueDate: formatDateBR(row.due_date),
      statusLabel: remaining < 0 ? 'VENCIDA' : remaining === 0 ? 'VENCE HOJE' : 'QUASE VENCENDO',
    }

    for (const r of (recipients ?? []) as unknown as { profile: { email: string; full_name: string } | null }[]) {
      if (!r.profile?.email) continue
      const list = recipientMap.get(r.profile.email) ?? []
      list.push(item)
      recipientMap.set(r.profile.email, list)
    }
  }

  const client = new SMTPClient({
    connection: {
      hostname: 'smtp.gmail.com',
      port: 465,
      tls: true,
      auth: { username: GMAIL_USER, password: GMAIL_APP_PASSWORD },
    },
  })

  let emailsSent = 0
  let first = true
  for (const [email, items] of recipientMap) {
    if (!first) await sleep(DELAY_BETWEEN_EMAILS_MS)
    first = false

    const rows = items
      .map((i) => `<tr><td>${i.statusLabel}</td><td>${i.obligationName}</td><td>${i.clientName}</td><td>${i.dueDate}</td></tr>`)
      .join('')

    await client.send({
      from: GMAIL_USER,
      to: email,
      subject: `Lidera Agenda — ${items.length} obrigação(ões) precisando de atenção`,
      html: `
        <p>Olá,</p>
        <p>As obrigações abaixo estão vencidas ou próximas do vencimento:</p>
        <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse">
          <thead><tr><th>Status</th><th>Obrigação</th><th>Cliente</th><th>Vencimento</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p>Acesse o Lidera Agenda para mais detalhes.</p>
      `,
    })
    emailsSent++
  }

  await client.close()

  const instanceIds = pending.map((row) => row.id)
  const { error: updateError } = await supabase
    .from('obligation_instances')
    .update({ last_alert_sent_on: today })
    .in('id', instanceIds)

  if (updateError) throw updateError

  return new Response(JSON.stringify({ alerted_instances: pending.length, emails_sent: emailsSent }), {
    headers: { 'Content-Type': 'application/json' },
  })
})
