-- Campos adicionais de cadastro de clientes: regime tributário, funcionários,
-- sócio/contato e e-mail de notificação, além de um código amigável (CLI-001, ...).
create type tax_regime as enum ('MEI', 'Simples Nacional', 'Lucro Presumido', 'Lucro Real');

create sequence if not exists clients_code_seq;

alter table clients
  add column code text,
  add column tax_regime tax_regime,
  add column has_employees boolean not null default false,
  add column contact_name text,
  add column contact_email text;

alter table clients
  alter column code set default ('CLI-' || lpad(nextval('clients_code_seq')::text, 3, '0'));

update clients
  set code = 'CLI-' || lpad(nextval('clients_code_seq')::text, 3, '0')
  where code is null;

alter table clients
  alter column code set not null,
  add constraint clients_code_key unique (code);
