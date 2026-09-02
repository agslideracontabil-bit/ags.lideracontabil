-- Código amigável por ocorrência (REG-001, REG-002, ...) para o Controle de Entregas
create sequence if not exists obligation_instances_code_seq;

alter table obligation_instances add column code text;

alter table obligation_instances
  alter column code set default ('REG-' || lpad(nextval('obligation_instances_code_seq')::text, 3, '0'));

update obligation_instances
  set code = 'REG-' || lpad(nextval('obligation_instances_code_seq')::text, 3, '0')
  where code is null;

alter table obligation_instances
  alter column code set not null,
  add constraint obligation_instances_code_key unique (code);

-- Auditoria genérica: qualquer insert/update/delete em obligation_instances (criação
-- automática pela geração mensal, conclusão manual, etc.) fica registrado em
-- audit_log, com quem fez (auth.uid(), nulo quando é a geração automática via
-- service_role) e o snapshot da linha antes/depois.
create or replace function log_audit_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into audit_log (table_name, record_id, action, changed_by, old_data, new_data)
  values (
    TG_TABLE_NAME,
    coalesce(NEW.id, OLD.id),
    TG_OP,
    auth.uid(),
    case when TG_OP in ('UPDATE', 'DELETE') then to_jsonb(OLD) else null end,
    case when TG_OP in ('INSERT', 'UPDATE') then to_jsonb(NEW) else null end
  );
  return coalesce(NEW, OLD);
end;
$$;

create trigger obligation_instances_audit
  after insert or update or delete on obligation_instances
  for each row execute function log_audit_change();
