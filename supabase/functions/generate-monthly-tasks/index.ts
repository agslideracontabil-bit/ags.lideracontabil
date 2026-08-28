// Supabase Edge Function: generate-monthly-tasks
//
// Para cada cliente ativo x template ativo, cria a task_instance do mês
// corrente (se ainda não existir) e resolve dependências cross-month,
// vinculando à task_instance de origem em competence_month - offset_months.
//
// Pensada para ser chamada uma vez por mês (ver README para agendamento via pg_cron).

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

interface Client {
  id: string
}

interface ServiceTemplate {
  id: string
  due_day: number
  depends_on_template_id: string | null
  depends_on_offset_months: number
}

interface TaskInstance {
  id: string
  template_id: string
  client_id: string
  competence_month: string
}

function firstDayOfCurrentMonth(): Date {
  const now = new Date()
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1))
}

function addMonths(date: Date, delta: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, 1))
}

function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function dueDateFor(competenceMonth: Date, dueDay: number): string {
  const year = competenceMonth.getUTCFullYear()
  const month = competenceMonth.getUTCMonth()
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const day = Math.min(dueDay, lastDayOfMonth)
  return toISODate(new Date(Date.UTC(year, month, day)))
}

Deno.serve(async () => {
  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY)

  const competenceMonth = firstDayOfCurrentMonth()
  const competenceMonthISO = toISODate(competenceMonth)

  const [{ data: clients, error: clientsError }, { data: templates, error: templatesError }] = await Promise.all([
    supabase.from('clients').select('id').eq('active', true),
    supabase.from('service_templates').select('id, due_day, depends_on_template_id, depends_on_offset_months').eq('active', true),
  ])

  if (clientsError) throw clientsError
  if (templatesError) throw templatesError

  const activeClients = (clients ?? []) as Client[]
  const activeTemplates = (templates ?? []) as ServiceTemplate[]

  const created: TaskInstance[] = []
  let skipped = 0

  for (const client of activeClients) {
    for (const template of activeTemplates) {
      const { data: existing, error: existingError } = await supabase
        .from('task_instances')
        .select('id')
        .eq('client_id', client.id)
        .eq('template_id', template.id)
        .eq('competence_month', competenceMonthISO)
        .maybeSingle()

      if (existingError) throw existingError
      if (existing) {
        skipped++
        continue
      }

      const { data: inserted, error: insertError } = await supabase
        .from('task_instances')
        .insert({
          template_id: template.id,
          client_id: client.id,
          competence_month: competenceMonthISO,
          due_date: dueDateFor(competenceMonth, template.due_day),
          status: 'pendente',
        })
        .select('id, template_id, client_id, competence_month')
        .single()

      if (insertError) throw insertError
      created.push(inserted as TaskInstance)
    }
  }

  // Resolve dependências cross-month para as tarefas recém-criadas
  let dependenciesLinked = 0
  for (const task of created) {
    const template = activeTemplates.find((t) => t.id === task.template_id)
    if (!template?.depends_on_template_id) continue

    const sourceCompetenceMonth = toISODate(
      addMonths(new Date(`${task.competence_month}T00:00:00Z`), -template.depends_on_offset_months),
    )

    const { data: sourceTask, error: sourceError } = await supabase
      .from('task_instances')
      .select('id')
      .eq('client_id', task.client_id)
      .eq('template_id', template.depends_on_template_id)
      .eq('competence_month', sourceCompetenceMonth)
      .maybeSingle()

    if (sourceError) throw sourceError
    if (!sourceTask) continue

    const { error: depError } = await supabase.from('task_dependencies').insert({
      task_instance_id: task.id,
      depends_on_task_instance_id: sourceTask.id,
    })

    if (depError) throw depError
    dependenciesLinked++
  }

  return new Response(
    JSON.stringify({
      competence_month: competenceMonthISO,
      tasks_created: created.length,
      tasks_skipped_existing: skipped,
      dependencies_linked: dependenciesLinked,
    }),
    { headers: { 'Content-Type': 'application/json' } },
  )
})
