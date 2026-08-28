import { supabase } from '../../lib/supabaseClient'
import type { ServiceTemplate } from '../../types/db'

export async function fetchTemplates(): Promise<ServiceTemplate[]> {
  const { data, error } = await supabase.from('service_templates').select('*').order('name', { ascending: true })
  if (error) throw error
  return (data ?? []) as ServiceTemplate[]
}

export type TemplateInput = Pick<
  ServiceTemplate,
  'name' | 'description' | 'due_day' | 'depends_on_template_id' | 'depends_on_offset_months'
>

export async function createTemplate(input: TemplateInput): Promise<void> {
  const { error } = await supabase.from('service_templates').insert(input)
  if (error) throw error
}

export async function updateTemplate(id: string, input: Partial<TemplateInput & { active: boolean }>): Promise<void> {
  const { error } = await supabase.from('service_templates').update(input).eq('id', id)
  if (error) throw error
}
