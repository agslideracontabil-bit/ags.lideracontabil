-- ============================================
-- 1. TIPOS (ENUMS)
-- ============================================
create type user_role as enum ('admin_master', 'gerencia', 'usuario');
create type task_status as enum ('pendente', 'em_andamento', 'concluida', 'atrasada');
create type request_status as enum ('pendente', 'aprovado', 'rejeitado');

-- ============================================
-- 2. TABELAS
-- ============================================

-- Perfis (estende auth.users)
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  role user_role not null default 'usuario',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Clientes do escritório
create table clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cnpj text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Templates de serviço (o "tipo" de tarefa, recorrente mensalmente)
create table service_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,                         -- ex: "Apuração de Impostos"
  description text,
  due_day int not null check (due_day between 1 and 31),
  depends_on_template_id uuid references service_templates(id),
  depends_on_offset_months int not null default 0, -- 0 = mesmo mês, 1 = mês anterior
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Instância real de uma tarefa, gerada mensalmente para cada cliente
create table task_instances (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references service_templates(id),
  client_id uuid not null references clients(id),
  competence_month date not null,   -- sempre dia 1 do mês de competência
  due_date date not null,
  status task_status not null default 'pendente',
  assigned_to uuid references profiles(id),
  completed_at timestamptz,
  completed_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  unique (template_id, client_id, competence_month)
);

-- Vínculo de dependência entre instâncias reais (resolvido na geração mensal)
create table task_dependencies (
  task_instance_id uuid not null references task_instances(id) on delete cascade,
  depends_on_task_instance_id uuid not null references task_instances(id) on delete cascade,
  primary key (task_instance_id, depends_on_task_instance_id)
);

-- Solicitações de troca de prazo
create table deadline_change_requests (
  id uuid primary key default gen_random_uuid(),
  task_instance_id uuid not null references task_instances(id),
  requested_by uuid not null references profiles(id),
  current_due_date date not null,
  requested_due_date date not null,
  reason text,
  status request_status not null default 'pendente',
  reviewed_by uuid references profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Log de auditoria
create table audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  record_id uuid not null,
  action text not null,
  changed_by uuid references profiles(id),
  changed_at timestamptz not null default now(),
  old_data jsonb,
  new_data jsonb
);

-- ============================================
-- 3. FUNÇÃO: concluir tarefa respeitando dependências
-- ============================================
create or replace function complete_task(p_task_instance_id uuid)
returns void
language plpgsql
security definer
as $$
declare
  pending_deps int;
begin
  select count(*) into pending_deps
  from task_dependencies td
  join task_instances ti on ti.id = td.depends_on_task_instance_id
  where td.task_instance_id = p_task_instance_id
    and ti.status <> 'concluida';

  if pending_deps > 0 then
    raise exception 'Existem % dependência(s) não concluída(s)', pending_deps;
  end if;

  update task_instances
  set status = 'concluida', completed_at = now(), completed_by = auth.uid()
  where id = p_task_instance_id;
end;
$$;

-- ============================================
-- 4. FUNÇÃO: aprovar/rejeitar troca de prazo
-- ============================================
create or replace function review_deadline_change_request(
  p_request_id uuid,
  p_approve boolean
)
returns void
language plpgsql
security definer
as $$
declare
  v_task_id uuid;
  v_new_date date;
begin
  select task_instance_id, requested_due_date
  into v_task_id, v_new_date
  from deadline_change_requests
  where id = p_request_id and status = 'pendente';

  if v_task_id is null then
    raise exception 'Solicitação não encontrada ou já revisada';
  end if;

  update deadline_change_requests
  set status = case when p_approve then 'aprovado' else 'rejeitado' end,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_request_id;

  if p_approve then
    update task_instances set due_date = v_new_date where id = v_task_id;

    insert into audit_log (table_name, record_id, action, changed_by, new_data)
    values ('task_instances', v_task_id, 'deadline_change_approved', auth.uid(),
            jsonb_build_object('new_due_date', v_new_date));
  end if;
end;
$$;

-- ============================================
-- 5. RLS
-- ============================================
alter table profiles enable row level security;
alter table clients enable row level security;
alter table service_templates enable row level security;
alter table task_instances enable row level security;
alter table task_dependencies enable row level security;
alter table deadline_change_requests enable row level security;
alter table audit_log enable row level security;

-- helper: pega o role do usuário logado
create or replace function current_user_role()
returns user_role
language sql stable
as $$
  select role from profiles where id = auth.uid();
$$;

-- profiles
create policy "usuario ve o proprio perfil" on profiles
  for select using (id = auth.uid() or current_user_role() in ('gerencia','admin_master'));
create policy "admin_master gerencia perfis" on profiles
  for all using (current_user_role() = 'admin_master');

-- clients (leitura geral, escrita só admin_master)
create policy "todos leem clientes" on clients
  for select using (true);
create policy "admin_master edita clientes" on clients
  for insert with check (current_user_role() = 'admin_master');
create policy "admin_master atualiza clientes" on clients
  for update using (current_user_role() = 'admin_master');

-- service_templates (leitura geral, escrita só admin_master)
create policy "todos leem templates" on service_templates
  for select using (true);
create policy "admin_master edita templates" on service_templates
  for insert with check (current_user_role() = 'admin_master');
create policy "admin_master atualiza templates" on service_templates
  for update using (current_user_role() = 'admin_master');

-- task_instances
create policy "usuario ve suas tarefas" on task_instances
  for select using (
    assigned_to = auth.uid() or current_user_role() in ('gerencia','admin_master')
  );
create policy "gerencia e admin gerenciam tarefas" on task_instances
  for update using (current_user_role() in ('gerencia','admin_master'));

-- task_dependencies (leitura segue a mesma regra de task_instances)
create policy "ve dependencias das proprias tarefas" on task_dependencies
  for select using (
    exists (
      select 1 from task_instances ti
      where ti.id = task_dependencies.task_instance_id
        and (ti.assigned_to = auth.uid() or current_user_role() in ('gerencia','admin_master'))
    )
  );

-- deadline_change_requests
create policy "usuario ve e cria suas solicitacoes" on deadline_change_requests
  for select using (
    requested_by = auth.uid() or current_user_role() in ('gerencia','admin_master')
  );
create policy "usuario cria solicitacao" on deadline_change_requests
  for insert with check (requested_by = auth.uid());
create policy "gerencia e admin revisam solicitacoes" on deadline_change_requests
  for update using (current_user_role() in ('gerencia','admin_master'));

-- audit_log (só leitura para gerencia/admin_master)
create policy "gerencia e admin leem auditoria" on audit_log
  for select using (current_user_role() in ('gerencia','admin_master'));
