# Lidera Agenda

Aplicação de gestão de tarefas recorrentes para o escritório **Lidera Contábil**: cadastro de clientes, templates de serviços contábeis recorrentes, geração mensal automática de tarefas (com dependências entre competências) e fluxo de aprovação de troca de prazo.

## Stack

- [Vite](https://vitejs.dev/) + React + TypeScript
- [Supabase](https://supabase.com/) — Auth, Postgres (RLS) e Edge Functions
- React Router
- Deploy estático na Vercel

## Estrutura

```
src/
  main.tsx, App.tsx
  lib/supabaseClient.ts, lib/date.ts
  contexts/AuthContext.tsx
  routes/            Login, Dashboard, Tasks, Clients, Templates, Users, Approvals
  features/          tasks, clients, templates, approvals, users (chamadas ao Supabase)
  components/ui/     Button, Card, Badge, Input, Modal
  components/layout/ Sidebar, Header, AppLayout
  styles/tokens.css  paleta e tokens visuais
supabase/
  migrations/0001_init.sql              schema, RLS e RPCs
  functions/generate-monthly-tasks/     geração mensal de tarefas
```

## Papéis de acesso

| Papel          | Permissões |
|----------------|------------|
| `admin_master` | Acesso total: usuários, clientes, templates, tarefas, aprovações |
| `gerencia`     | Vê/gerencia tarefas e clientes, aprova/rejeita trocas de prazo, reatribui tarefas |
| `usuario`      | Vê só as tarefas atribuídas a si, conclui (respeitando dependências) e solicita troca de prazo |

O papel de cada usuário fica na tabela `profiles.role` e é lido pelo `AuthContext` (`src/contexts/AuthContext.tsx`). As rotas são protegidas pelo componente `RequireRole` (`src/components/RequireRole.tsx`).

As ações de concluir tarefa e revisar solicitação de prazo **sempre** passam pelas funções RPC `complete_task` e `review_deadline_change_request` (nunca por `update` direto do front-end), garantindo que as regras de negócio (dependências, auditoria) sejam sempre aplicadas.

## 1. Pré-requisitos

- Node.js 18+ e npm
- Uma conta e projeto no [Supabase](https://supabase.com/dashboard)
- (Opcional, recomendado) [Supabase CLI](https://supabase.com/docs/guides/cli) para rodar migrations e deployar a Edge Function

## 2. Instalar dependências

```bash
npm install
```

## 3. Configurar variáveis de ambiente

```bash
cp .env.example .env
```

Preencha com os dados do seu projeto Supabase (Project Settings → API):

```
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_ANON_KEY=sua-anon-key
```

## 4. Rodar as migrations

**Opção A — Supabase CLI:**

```bash
supabase login
supabase link --project-ref SEU-PROJECT-REF
supabase db push
```

**Opção B — SQL Editor do painel Supabase:**

Cole o conteúdo de `supabase/migrations/0001_init.sql` no SQL Editor do seu projeto e execute.

Isso cria as tabelas (`profiles`, `clients`, `service_templates`, `task_instances`, `task_dependencies`, `deadline_change_requests`, `audit_log`), habilita RLS com as políticas por papel, e cria as funções `complete_task` e `review_deadline_change_request`.

### Criando o primeiro usuário admin_master

O schema não cria automaticamente uma linha em `profiles` ao cadastrar um usuário no Supabase Auth (não há trigger `on auth.users insert` no SQL fornecido), e a tela **Usuários** do app só existe para quem já está logado como `admin_master`. Então o primeiro admin precisa ser criado manualmente, uma única vez:

1. No painel Supabase → Authentication → Users → **Add user**, crie o usuário com e-mail/senha.
2. No SQL Editor, insira o perfil correspondente usando o mesmo `id` do usuário criado:

   ```sql
   insert into profiles (id, full_name, email, role)
   values ('uuid-do-usuario-criado', 'Nome Completo', 'email@lideracontabil.com.br', 'admin_master');
   ```

3. A partir daí, faça login com esse usuário e cadastre todo mundo pela tela **Usuários → Novo usuário** (ver seção abaixo).

### Cadastro de usuários pela tela Usuários (Edge Function `admin-create-user`)

Criar um usuário de fato (Auth + `profiles`) exige a `service_role key`, que nunca deve ir para o front-end. Por isso o botão **Novo usuário** chama a Edge Function `admin-create-user`, que roda no servidor: ela confere que quem está chamando é `admin_master` (usando o JWT de quem chamou) e só então cria o usuário no Auth (com a senha provisória informada) e a linha em `profiles`.

Deploy da function:

```bash
supabase functions deploy admin-create-user --project-ref SEU-PROJECT-REF
```

Assim como a `generate-monthly-tasks`, ela usa `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`, já injetadas automaticamente pelo runtime — não precisa configurar secrets adicionais.

## 5. Rodar localmente

```bash
npm run dev
```

## 6. Deploy da Edge Function `generate-monthly-tasks`

```bash
supabase functions deploy generate-monthly-tasks --project-ref SEU-PROJECT-REF
```

A função usa `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY`, que já são injetadas automaticamente no runtime de Edge Functions do Supabase (não precisa configurar secrets adicionais).

Ela cria, para cada cliente ativo × template ativo, a `task_instance` do mês corrente (se ainda não existir) e resolve as dependências cross-month buscando a `task_instance` do mesmo cliente/template de origem em `competence_month − depends_on_offset_months` meses.

### Agendando via pg_cron (todo dia 1 do mês)

No SQL Editor do Supabase:

```sql
-- habilita as extensões necessárias (uma vez só)
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'generate-monthly-tasks',
  '0 3 1 * *', -- todo dia 1 do mês, às 03:00 UTC
  $$
  select net.http_post(
    url := 'https://SEU-PROJETO.supabase.co/functions/v1/generate-monthly-tasks',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer SUA_SERVICE_ROLE_KEY'
    ),
    body := '{}'::jsonb
  );
  $$
);
```

> Guarde a `service_role key` com cuidado — ela dá acesso total ao banco, ignorando RLS. Prefira armazená-la usando [Supabase Vault](https://supabase.com/docs/guides/database/vault) e referenciá-la na função em vez de deixá-la em texto puro na definição do cron job, se o seu plano suportar.

Para rodar manualmente uma vez (teste):

```bash
supabase functions invoke generate-monthly-tasks
```

## 7. Deploy do front-end na Vercel

1. Suba o repositório para o GitHub.
2. Na Vercel, importe o repositório (framework preset: **Vite**).
3. Configure as variáveis de ambiente do projeto na Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Build command: `npm run build` — Output directory: `dist`.

## Paleta visual

Definida em `src/styles/tokens.css`:

```css
--lc-navy: #0a2f6b;      /* header e sidebar */
--lc-blue: #1b6fbf;
--lc-cyan: #1fc8db;      /* CTAs primários */
--lc-bg-light: #f4f6f8;
--lc-text-dark: #1a1a1a;
```
