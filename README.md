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
  routes/            Login, Dashboard, Tasks, Clients, Templates, Users, Approvals, Obligations
  features/          tasks, clients, templates, approvals, users, obligations (chamadas ao Supabase)
  components/ui/     Button, Card, Badge, Input, Modal
  components/layout/ Sidebar, Header, AppLayout, AuthLayout
  styles/tokens.css  paleta e tokens visuais
supabase/
  migrations/                              0001 schema/RLS/RPCs, 0002-0006 ajustes e módulo de obrigações
  functions/generate-monthly-tasks/        geração mensal de tarefas
  functions/admin-create-user/             cadastro de usuário (admin)
  functions/generate-obligation-instances/ geração das ocorrências de obrigações
  functions/send-obligation-alerts/        alertas por e-mail (Gmail SMTP)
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

### Rodando as migrations seguintes

Depois da `0001_init.sql`, rode também, na ordem, os arquivos de `supabase/migrations/`: `0002_fix_role_recursion.sql`, `0003_self_signup_profile.sql`, `0004_drop_self_signup_policy.sql`, `0005_client_registration_fields.sql`, `0006_obligations.sql` e `0007_obligation_instance_audit.sql` (mesmo processo: colar o conteúdo no SQL Editor e executar, ou `supabase db push` se estiver usando a CLI). O `0004` desfaz o `0003` de propósito — o cadastro de usuários acabou sendo feito só pelo admin (ver abaixo), então a policy de autocadastro não deve ficar ativa. O `0005` adiciona os campos de cadastro de cliente (regime tributário, funcionários, sócio/contato, e-mail) e um código amigável (`CLI-001`, `CLI-002`, ...) gerado automaticamente. O `0006` cria o módulo de **Obrigações e Rotinas** (ver seção própria abaixo). O `0007` adiciona o código amigável das ocorrências (`REG-001`, ...) e a auditoria automática (ver "Controle de Entregas" abaixo).

> **Importante**: em Authentication → Providers (ou Sign In / Providers, dependendo da versão do painel) → Email, deixe **desligado** "Allow new users to sign up" (autocadastro público). Sem a policy do passo acima, um novo usuário criado via `signUp` público nem conseguiria ter uma linha em `profiles`, mas é mais seguro travar isso na origem: cadastros só devem acontecer pela tela **Usuários** do app.

### Cadastro de usuários (tela Usuários → Edge Function `admin-create-user`)

Criar um usuário de fato (Auth + `profiles`) exige a `service_role key`, que nunca deve ir para o front-end. Por isso o botão **Novo usuário**, na tela **Usuários** (só visível para `admin_master`), chama a Edge Function `admin-create-user`, que roda no servidor: ela confere que quem está chamando é `admin_master` (usando o JWT de quem chamou) e só então cria o usuário no Auth (com a senha provisória informada) e a linha em `profiles`, já com o papel escolhido.

**Publicando a function pelo painel do Supabase (sem precisar de terminal/CLI):**

1. No menu lateral do painel do Supabase, clique em **Edge Functions** (ícone de raio/função — é uma seção diferente do **SQL Editor**, que só roda SQL).
2. Clique em **Create a new function** / **Deploy a new function**.
3. Nome da function: `admin-create-user` (exatamente esse nome).
4. Cole o conteúdo de `supabase/functions/admin-create-user/index.ts` no editor de código.
5. Publique.

Se preferir a CLI:

```bash
supabase functions deploy admin-create-user --project-ref SEU-PROJECT-REF
```

Assim como a `generate-monthly-tasks`, ela usa `SUPABASE_URL`, `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`, já injetadas automaticamente pelo runtime — não precisa configurar secrets adicionais.

### Criando o primeiro usuário admin_master

Como a tela **Usuários** só é visível para quem já é `admin_master`, e o cadastro normal exige estar logado como admin, o primeiro precisa ser criado manualmente, uma única vez:

1. No painel Supabase → Authentication → Users → **Add user**, crie o usuário com e-mail/senha.
2. No SQL Editor, insira o perfil correspondente usando o mesmo `id` do usuário criado:

   ```sql
   insert into profiles (id, full_name, email, role)
   values ('uuid-do-usuario-criado', 'Nome Completo', 'email@lideracontabil.com.br', 'admin_master');
   ```

3. A partir daí, faça login com esse usuário e cadastre todo mundo pela tela **Usuários → Novo usuário**.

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

## Módulo de Obrigações e Rotinas (Fiscal, Contábil, DP)

Tela **Obrigações** (`admin_master` cadastra; `gerencia` e `admin_master` visualizam e concluem). Cada obrigação tem:

- **Regra de vencimento**: dia fixo do mês, último dia útil do mês, ou data específica por cliente (ex: validade do certificado digital — cadastrada individualmente para cada cliente, na própria tela de edição da obrigação).
- **Regime tributário**: se preenchido, a obrigação só é gerada para clientes daquele regime; se vazio, vale para todos.
- **Destinatários do alerta**: escolhidos manualmente por obrigação (membros da equipe cadastrados em Usuários).

Duas Edge Functions cuidam da parte automática:

- `generate-obligation-instances` — roda diariamente, cria a ocorrência (`obligation_instance`) do mês corrente para cada cliente elegível (ou a partir da data específica cadastrada, no caso de "data específica por cliente").
- `send-obligation-alerts` — roda diariamente, verifica quais ocorrências estão "quase vencendo" (dentro dos "Dias de Antecedência do Alerta") ou "vencidas", e manda **um e-mail de resumo por destinatário** (não um e-mail por obrigação) via Gmail SMTP, com um intervalo de alguns segundos entre o envio de cada destinatário — isso mantém o volume de e-mails baixo e evita que a conta do Gmail seja sinalizada como enviando spam.

> O campo **Prazo de Envio ao Cliente** é só informativo por enquanto (fica salvo no cadastro da obrigação) — o envio automático de e-mail é apenas para a equipe interna, não para os clientes.

### Controle de Entregas e auditoria

A segunda tabela da tela **Obrigações** ("Controle de Entregas e Status de Alertas") lista toda ocorrência gerada (`obligation_instances`), com código próprio (`REG-001`, ...), competência, vencimento, data prevista de envio ao cliente (vencimento − "Prazo de Envio ao Cliente"), dias para vencer, status do alerta (`NO PRAZO` / `ATENÇÃO` / `ATRASADO` / `OK - ENTREGUE`) e status de entrega (`PENDENTE` / `CONCLUÍDO`). A conclusão continua sendo manual, pelo botão **Concluir**.

Toda criação, alteração ou remoção de uma ocorrência (geração automática, conclusão manual, etc.) é gravada automaticamente em `audit_log` por um trigger de banco (`obligation_instances_audit`, criado em `0007_obligation_instance_audit.sql`) — não depende do front-end lembrar de registrar nada. O botão **Histórico**, em cada linha, mostra essa auditoria: quem alterou (ou "Sistema (geração automática)", quando foi a function de geração), quando, e o que mudou.

### Publicando as duas functions

Mesmo processo das outras (painel do Supabase → **Edge Functions** → **Create a new function**):

1. Crie a function `generate-obligation-instances`, colando o conteúdo de `supabase/functions/generate-obligation-instances/index.ts`.
2. Crie a function `send-obligation-alerts`, colando o conteúdo de `supabase/functions/send-obligation-alerts/index.ts`.

Ou via CLI:

```bash
supabase functions deploy generate-obligation-instances --project-ref SEU-PROJECT-REF
supabase functions deploy send-obligation-alerts --project-ref SEU-PROJECT-REF
```

### Configurando o envio pelo Gmail

`send-obligation-alerts` manda e-mail via SMTP do Gmail, usando uma **senha de app** (não a senha normal da conta — o Gmail bloqueia login de app com a senha normal quando a verificação em duas etapas está ativa, que é obrigatória para gerar essa senha):

1. Na conta do Gmail que vai enviar os e-mails, ative a **verificação em duas etapas** (myaccount.google.com/security).
2. Em seguida, gere uma **senha de app** em myaccount.google.com/apppasswords (escolha "Outro (nome personalizado)", ex: "Lidera Agenda").
3. No painel do Supabase, vá em **Edge Functions → Secrets** (ou **Project Settings → Edge Functions**) e adicione:
   - `GMAIL_USER` — o e-mail do Gmail (ex: `equipe@lideracontabil.com.br`, se for um Google Workspace, ou um `@gmail.com`).
   - `GMAIL_APP_PASSWORD` — a senha de app gerada no passo 2 (16 caracteres, sem espaços).
4. Redeploy da function `send-obligation-alerts` depois de salvar os secrets (para ela pegar os valores novos).

> Limite do Gmail: contas pessoais enviam até ~500 e-mails/dia, Google Workspace até ~2000/dia. Como o envio é um e-mail por destinatário (resumo de tudo que está pendente), isso é mais do que suficiente para uma equipe interna.

### Agendando as duas via pg_cron (diariamente)

```sql
select cron.schedule(
  'generate-obligation-instances',
  '0 2 * * *', -- todo dia, às 02:00 UTC
  $$
  select net.http_post(
    url := 'https://SEU-PROJETO.supabase.co/functions/v1/generate-obligation-instances',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer SUA_SERVICE_ROLE_KEY'),
    body := '{}'::jsonb
  );
  $$
);

select cron.schedule(
  'send-obligation-alerts',
  '0 3 * * *', -- todo dia, às 03:00 UTC (depois da geração acima)
  $$
  select net.http_post(
    url := 'https://SEU-PROJETO.supabase.co/functions/v1/send-obligation-alerts',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer SUA_SERVICE_ROLE_KEY'),
    body := '{}'::jsonb
  );
  $$
);
```

Para testar manualmente:

```bash
supabase functions invoke generate-obligation-instances
supabase functions invoke send-obligation-alerts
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
