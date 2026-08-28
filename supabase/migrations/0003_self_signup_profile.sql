-- Permite que o próprio usuário recém-cadastrado crie sua linha em profiles
-- (o front-end faz isso automaticamente no primeiro login, com role = 'usuario').
create policy "usuario cria proprio perfil" on profiles
  for insert
  with check (id = auth.uid());
