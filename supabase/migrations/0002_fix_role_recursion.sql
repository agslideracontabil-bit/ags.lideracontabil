-- current_user_role() é usada dentro das próprias policies de RLS de profiles
-- (e de outras tabelas). Sem SECURITY DEFINER, a consulta interna dela também é
-- filtrada pelas policies de profiles, que chamam current_user_role() de novo —
-- gerando recursão infinita ("stack depth limit exceeded").
--
-- Com SECURITY DEFINER (rodando como o dono da função, que no Supabase ignora RLS),
-- a consulta interna deixa de reavaliar as policies, quebrando o ciclo.
create or replace function current_user_role()
returns user_role
language sql
security definer
set search_path = public
stable
as $$
  select role from profiles where id = auth.uid();
$$;
