-- Reverte 0003: o cadastro de usuários agora é feito só pelo admin_master (tela
-- Usuários -> Edge Function admin-create-user), não por autocadastro. Sem essa
-- policy, ninguém além do admin (via service_role, que ignora RLS) consegue
-- inserir em profiles.
drop policy if exists "usuario cria proprio perfil" on profiles;
