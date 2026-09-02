-- ============================================
-- Módulo de Obrigações e Rotinas (Fiscal, Contábil, DP)
-- ============================================

create type due_rule_type as enum ('fixed_day', 'last_business_day', 'specific_date_per_client');

create sequence if not exists obligations_code_seq;

-- Cadastro da obrigação (o "template" da rotina, ex: "Guia Única MEI (DAS-MEI)")
create table obligations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('OBR-' || lpad(nextval('obligations_code_seq')::text, 3, '0')),
  name text not null,
  area text not null,                        -- Fiscal, Contábil, DP / Social, Geral, ...
  tax_regime tax_regime,                      -- null = aplica a clientes de qualquer regime
  due_rule_type due_rule_type not null,
  due_day int check (due_day between 1 and 31), -- usado só quando due_rule_type = 'fixed_day'
  alert_days_before int not null default 5,     -- Dias Antecedência Alerta
  client_notice_days int,                       -- Prazo Envio Cliente (informativo, dias antes do vencimento)
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Destinatários internos (membros da equipe) que recebem alerta desta obrigação
create table obligation_recipients (
  obligation_id uuid not null references obligations(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  primary key (obligation_id, profile_id)
);

-- Datas específicas por cliente, para obrigações do tipo 'specific_date_per_client'
-- (ex: validade do certificado digital de cada cliente)
create table obligation_client_dates (
  id uuid primary key default gen_random_uuid(),
  obligation_id uuid not null references obligations(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  specific_date date not null,
  unique (obligation_id, client_id)
);

-- Ocorrência real da obrigação para um cliente num vencimento específico
-- (gerada pela function generate-obligation-instances)
create table obligation_instances (
  id uuid primary key default gen_random_uuid(),
  obligation_id uuid not null references obligations(id),
  client_id uuid not null references clients(id),
  due_date date not null,
  status task_status not null default 'pendente',
  completed_at timestamptz,
  completed_by uuid references profiles(id),
  last_alert_sent_on date,
  created_at timestamptz not null default now(),
  unique (obligation_id, client_id, due_date)
);

-- ============================================
-- RLS
-- ============================================
alter table obligations enable row level security;
alter table obligation_recipients enable row level security;
alter table obligation_client_dates enable row level security;
alter table obligation_instances enable row level security;

create policy "gerencia e admin leem obrigacoes" on obligations
  for select using (current_user_role() in ('gerencia', 'admin_master'));
create policy "admin_master cria obrigacoes" on obligations
  for insert with check (current_user_role() = 'admin_master');
create policy "admin_master atualiza obrigacoes" on obligations
  for update using (current_user_role() = 'admin_master');

create policy "gerencia e admin leem destinatarios" on obligation_recipients
  for select using (current_user_role() in ('gerencia', 'admin_master'));
create policy "admin_master gerencia destinatarios" on obligation_recipients
  for all using (current_user_role() = 'admin_master');

create policy "gerencia e admin leem datas especificas" on obligation_client_dates
  for select using (current_user_role() in ('gerencia', 'admin_master'));
create policy "admin_master gerencia datas especificas" on obligation_client_dates
  for all using (current_user_role() = 'admin_master');

create policy "gerencia e admin leem instancias" on obligation_instances
  for select using (current_user_role() in ('gerencia', 'admin_master'));
create policy "gerencia e admin atualizam instancias" on obligation_instances
  for update using (current_user_role() in ('gerencia', 'admin_master'));
