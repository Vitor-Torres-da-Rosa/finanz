-- ============================================================
-- Caixa — esquema e segurança para Supabase
--
-- Rode este arquivo inteiro no SQL Editor do painel do Supabase.
-- Ele pode ser rodado mais de uma vez sem quebrar nada.
--
-- Regra central: toda tabela tem user_id e Row Level Security
-- ligada. O Postgres só devolve as linhas de quem está logado,
-- mesmo que o aplicativo peça outra coisa.
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- Funções auxiliares
-- ------------------------------------------------------------

-- Mantém atualizado_em sempre em dia. É o que a sincronização usa
-- para saber o que mudou desde a última vez.
create or replace function public.marcar_atualizacao()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

-- Cria o perfil assim que a pessoa se cadastra (e-mail, Google, etc).
create or replace function public.criar_perfil()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ------------------------------------------------------------
-- Perfil
-- ------------------------------------------------------------

create table if not exists public.perfis (
  id                    uuid primary key references auth.users (id) on delete cascade,
  nome                  text        not null default '',
  telefone              text        not null default '',
  reserva_meses         smallint    not null default 6  check (reserva_meses between 1 and 24),
  idade_atual           smallint    not null default 30 check (idade_atual between 14 and 100),
  idade_aposentadoria   smallint    not null default 60 check (idade_aposentadoria between 15 and 110),
  aporte_mensal         bigint      not null default 0  check (aporte_mensal >= 0),
  rendimento_anual      numeric(5,2) not null default 8 check (rendimento_anual between 0 and 60),
  orcamento_geral       bigint      not null default 0  check (orcamento_geral >= 0),
  objetivos             text[]      not null default '{}',
  inflacao_anual        numeric(5,2) not null default 4 check (inflacao_anual between 0 and 40),
  retirada_anual        numeric(5,2) not null default 4 check (retirada_anual between 0 and 20),
  meta_patrimonio       bigint      not null default 0  check (meta_patrimonio >= 0),
  conta_aposentadoria   text,
  reserva_ligada        boolean     not null default true,
  reserva_conta         text,
  reserva_manual        bigint      not null default 0  check (reserva_manual >= 0),
  tipos_registro        text[]      not null default '{}',
  regras_categoria jsonb  not null default '{}'::jsonb,
  pares_ignorados  jsonb  not null default '[]'::jsonb,
  importacoes      jsonb  not null default '[]'::jsonb,
  propostas        jsonb  not null default '[]'::jsonb,
  revisados        jsonb  not null default '{}'::jsonb,
  taxas            jsonb  not null default '{}'::jsonb,
  negocio          text   not null default '',
  contato          text   not null default '',
  meta_economia    smallint not null default 20,
  -- Ofertas de renda fixa que a pessoa anotou (banco, tipo, taxa, prazo).
  ofertas_rf       jsonb  not null default '[]'::jsonb check (jsonb_typeof(ofertas_rf) = 'array'),
  criado_em             timestamptz not null default now(),
  atualizado_em         timestamptz not null default now()
);

-- ------------------------------------------------------------
-- Contas do usuário (Nubank, Itaú, carteira...)
-- ------------------------------------------------------------

create table if not exists public.contas (
  id            text        primary key,
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  nome          text        not null check (length(nome) between 1 and 40),
  tipo          text        not null default 'Conta corrente',
  saldo_inicial bigint      not null default 0,
  cor           text        not null default '#E9B44C',
  banco         text        not null default '',
  fechamento    smallint    not null default 0,
  vencimento    smallint    not null default 0,
  limite        bigint      not null default 0,
  -- Cartão: partes de faturas pagas por outra pessoa (pagamento parcial).
  pagos_por_outros jsonb    not null default '[]'::jsonb,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em   timestamptz
);

-- ------------------------------------------------------------
-- Lançamentos: entradas, saídas e transferências
-- ------------------------------------------------------------

create table if not exists public.lancamentos (
  id                text        primary key,
  user_id           uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  tipo              text        not null check (tipo in ('entrada', 'saida', 'transferencia')),
  valor             bigint      not null check (valor > 0),
  descricao         text        not null default '',
  categoria         text        not null default 'Outros',
  subcategoria      text        not null default '',
  importacao_id     text        not null default '',
  data              date        not null,
  conta_id          text        references public.contas (id) on delete set null,
  conta_destino_id  text        references public.contas (id) on delete set null,
  -- Transferência: o dia em que o dinheiro caiu no destino, quando difere
  -- do dia da saída. Juntando um par, a data que fica é a da saída — e o
  -- extrato da conta de destino traz a outra.
  data_destino      date,
  -- Transferência juntada: o id do lançamento do outro lado. Os dois ficam
  -- onde estão, somando no saldo das suas contas; a marca é o que os tira
  -- de receitas e despesas. Sem FK de propósito — perna órfã volta a ser
  -- lançamento comum em vez de derrubar o envio.
  par_transferencia text        not null default '',
  -- Parcelas de uma compra, ou as repetições de uma despesa fixa: o mesmo
  -- valor aqui junta todas, para dar para apagar o conjunto de uma vez.
  grupo             text        not null default '',
  -- Pagamento parcial de fatura: "idDoCartão|AAAA-MM" da fatura que esta
  -- saída ajudou a pagar.
  paga_fatura       text        not null default '',
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now(),
  excluido_em       timestamptz,
  -- Transferência precisa de duas contas diferentes.
  constraint transferencia_valida check (
    tipo <> 'transferencia'
    or (conta_destino_id is not null and conta_destino_id is distinct from conta_id)
  )
);

-- ------------------------------------------------------------
-- Investimentos
-- ------------------------------------------------------------

create table if not exists public.ativos (
  id            text        primary key,
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  nome          text        not null check (length(nome) between 1 and 50),
  classe        text        not null default 'Outros',
  aplicado      bigint      not null default 0 check (aplicado >= 0),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em   timestamptz
);

create table if not exists public.ativo_historico (
  id            text        primary key,
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  ativo_id      text        not null references public.ativos (id) on delete cascade,
  data          date        not null,
  valor         bigint      not null check (valor >= 0),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em   timestamptz,
  unique (ativo_id, data)
);

-- ------------------------------------------------------------
-- Metas e orçamento
-- ------------------------------------------------------------

create table if not exists public.metas (
  id            text        primary key,
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  nome          text        not null check (length(nome) between 1 and 50),
  alvo          bigint      not null check (alvo > 0),
  guardado      bigint      not null default 0 check (guardado >= 0),
  conta_id      text        references public.contas (id) on delete set null,
  prazo         date,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em   timestamptz
);

create table if not exists public.orcamentos (
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  categoria     text        not null check (length(categoria) between 1 and 30),
  valor         bigint      not null check (valor >= 0),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, categoria)
);

create table if not exists public.categorias_extras (
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  tipo          text        not null check (tipo in ('entrada', 'saida')),
  nome          text        not null check (length(nome) between 1 and 30),
  criado_em     timestamptz not null default now(),
  primary key (user_id, tipo, nome)
);

create table if not exists public.subcategorias_extras (
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  tipo          text        not null check (tipo in ('entrada', 'saida')),
  categoria     text        not null check (length(categoria) between 1 and 30),
  nome          text        not null check (length(nome) between 1 and 30),
  criado_em     timestamptz not null default now(),
  primary key (user_id, tipo, categoria, nome)
);

-- ------------------------------------------------------------
-- Empreendedor: clientes, serviços e pagamentos
-- ------------------------------------------------------------

create table if not exists public.clientes (
  id                 text        primary key,
  user_id            uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  nome               text        not null check (length(nome) between 1 and 60),
  telefone           text        not null default '',
  obs                text        not null default '',
  whatsapp           boolean     not null default true,
  telefones          jsonb       not null default '[]',
  endereco           text        not null default '',
  proximo_pagamento  date,
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),
  excluido_em        timestamptz
);

create table if not exists public.servicos (
  id            text        primary key,
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  cliente_id    text        not null references public.clientes (id) on delete cascade,
  nome          text        not null check (length(nome) between 1 and 60),
  tipo          text        not null default 'Serviço',
  valor         bigint      not null check (valor > 0),
  data          date        not null,
  obs           text        not null default '',
  -- O que saiu do bolso para este registro: lista de {nome, valor}.
  despesas      jsonb       not null default '[]' check (jsonb_typeof(despesas) = 'array'),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em   timestamptz
);

create table if not exists public.pagamentos (
  id            text        primary key,
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  cliente_id    text        not null references public.clientes (id) on delete cascade,
  servico_id    text        references public.servicos (id) on delete set null,
  parcela_id    text,
  lancamento_id text        references public.lancamentos (id) on delete set null,
  valor         bigint      not null check (valor > 0),
  data          date        not null,
  obs           text        not null default '' check (length(obs) <= 200),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em   timestamptz
);

-- Parcelas combinadas com o cliente: o que vence, quando e quanto.
create table if not exists public.parcelas (
  id            text        primary key,
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  cliente_id    text        not null references public.clientes (id) on delete cascade,
  servico_id    text        references public.servicos (id) on delete set null,
  pagamento_id  text        references public.pagamentos (id) on delete set null,
  numero        smallint    not null check (numero >= 1),
  total         smallint    not null check (total >= 1),
  valor         bigint      not null check (valor > 0),
  vencimento    date        not null,
  minimo        bigint      not null default 0 check (minimo >= 0),
  juros_atraso  numeric(5,2) not null default 0 check (juros_atraso between 0 and 100),
  quitada_em    date,
  adiada_em     date,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em   timestamptz
);

-- Uber e Corridas, Distribuição de Doces: uma tabela só. Cada linha diz
-- de que lista é (tipo) e leva os campos em `dados`.
create table if not exists public.empreendedor_registros (
  id            text        primary key,
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  tipo          text        not null check (length(tipo) between 1 and 40),
  dados         jsonb       not null default '{}'
                            check (jsonb_typeof(dados) = 'object' and octet_length(dados::text) <= 20000),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  excluido_em   timestamptz
);

-- ------------------------------------------------------------
-- Índices
-- ------------------------------------------------------------

create index if not exists idx_contas_user            on public.contas (user_id, atualizado_em);
create index if not exists idx_lancamentos_user       on public.lancamentos (user_id, atualizado_em);
create index if not exists idx_lancamentos_user_data  on public.lancamentos (user_id, data desc);
create index if not exists idx_lancamentos_conta      on public.lancamentos (conta_id);
create index if not exists idx_ativos_user            on public.ativos (user_id, atualizado_em);
create index if not exists idx_historico_user         on public.ativo_historico (user_id, ativo_id, data);
create index if not exists idx_metas_user             on public.metas (user_id, atualizado_em);
create index if not exists idx_clientes_user          on public.clientes (user_id, atualizado_em);
create index if not exists idx_servicos_user          on public.servicos (user_id, cliente_id);
create index if not exists idx_pagamentos_user        on public.pagamentos (user_id, cliente_id);
create index if not exists idx_parcelas_user         on public.parcelas (user_id, cliente_id, vencimento);
create index if not exists idx_pagamentos_parcela     on public.pagamentos (user_id, parcela_id);
create index if not exists idx_empreendedor_registros_user on public.empreendedor_registros (user_id, atualizado_em);

-- ------------------------------------------------------------
-- Row Level Security
--
-- É aqui que mora o isolamento entre usuários. Sem estas linhas,
-- qualquer pessoa com a chave pública leria os dados de todo mundo.
-- ------------------------------------------------------------

do $$
declare
  t text;
  tabelas text[] := array[
    'contas', 'lancamentos', 'ativos', 'ativo_historico', 'metas',
    'orcamentos', 'categorias_extras', 'subcategorias_extras', 'clientes', 'servicos', 'pagamentos', 'parcelas',
    'empreendedor_registros'
  ];
begin
  -- Perfil: a chave é a própria id do usuário.
  execute 'alter table public.perfis enable row level security';
  execute 'alter table public.perfis force row level security';
  execute 'drop policy if exists perfil_proprio on public.perfis';
  execute $p$
    create policy perfil_proprio on public.perfis
      for all to authenticated
      using (id = (select auth.uid()))
      with check (id = (select auth.uid()))
  $p$;

  -- Demais tabelas: a chave é user_id.
  foreach t in array tabelas loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('drop policy if exists %I on public.%I', 'dono_' || t, t);
    execute format($p$
      create policy %I on public.%I
        for all to authenticated
        using (user_id = (select auth.uid()))
        with check (user_id = (select auth.uid()))
    $p$, 'dono_' || t, t);
  end loop;
end;
$$;

-- ------------------------------------------------------------
-- Gatilhos de atualizado_em
-- ------------------------------------------------------------

do $$
declare
  t text;
  tabelas text[] := array[
    'perfis', 'contas', 'lancamentos', 'ativos', 'ativo_historico', 'metas',
    'orcamentos', 'clientes', 'servicos', 'pagamentos', 'parcelas', 'empreendedor_registros'
  ];
begin
  foreach t in array tabelas loop
    execute format('drop trigger if exists tg_atualizacao on public.%I', t);
    execute format(
      'create trigger tg_atualizacao before update on public.%I
         for each row execute function public.marcar_atualizacao()', t);
  end loop;
end;
$$;

-- Perfil criado junto com o usuário
drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil();

-- ------------------------------------------------------------
-- Permissões
--
-- anon é o papel de quem não fez login. Ele não precisa de nada
-- aqui: cadastro e login passam pelo serviço de autenticação,
-- não por estas tabelas.
-- ------------------------------------------------------------

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

-- Função no Postgres nasce com execute liberado para PUBLIC, e anon
-- herda de PUBLIC. Por isso revogar "from anon" não adianta nada aqui:
-- tem de ser "from public". As duas de gatilho são as nossas; o motor
-- já recusa chamá-las fora de um gatilho ("trigger functions can only
-- be called as triggers"), então isto é cinto além do suspensório.
-- Conferido que o gatilho de atualizado_em continua disparando depois.
revoke all on function public.marcar_atualizacao() from public;
revoke all on function public.criar_perfil() from public;

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- Repare que não damos privilégio automático para tabelas futuras. Isso é
-- de propósito: combina com a opção "Automatically expose new tables"
-- desligada no projeto. Tabela nova só entra na API depois de um grant
-- explícito, feito de olho no que ela guarda.

-- ------------------------------------------------------------
-- Instantâneos: o estado inteiro, um por dia, por conta
--
-- `dados` é o JSON do estado comprimido (gzip) e em base64. Comprimido
-- porque o estado de quem usa o app há um ano passa de meio mega em
-- texto, e são catorze deles por conta.
--
-- A chave (user_id, dia) é o que faz "um por dia": o app grava com
-- on_conflict e o segundo do mesmo dia só atualiza o primeiro.
--
-- Esta tabela NÃO entra na sincronização. Ela é lida sob demanda, na
-- tela de recuperar — baixar catorze estados inteiros a cada sincronia
-- seria mover megabytes para nada.
-- ------------------------------------------------------------

create table if not exists public.instantaneos (
  id        text        primary key,
  user_id   uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  dia       date        not null,
  -- 'dia' é a cópia automática. Qualquer outro valor é a cópia tirada
  -- antes de uma exclusão, e o texto conta o que estava prestes a sair:
  -- "antes de apagar 412 lançamentos do Banco Inter".
  motivo    text        not null default 'dia',
  resumo    text        not null default '',
  dados     text        not null,
  tamanho   integer     not null default 0 check (tamanho >= 0),
  criado_em timestamptz not null default now()
);

create index if not exists idx_instantaneos_user on public.instantaneos (user_id, dia desc);

-- ------------------------------------------------------------
-- Arquivos de extrato: o PDF, o OFX, o CSV, como o banco entregou
--
-- `conteudo` é o arquivo em base64. `importacao_id` liga de volta à
-- leva de lançamentos que saiu dele, que é o que a folha de Conferir
-- já usa para desfazer uma importação inteira.
--
-- Também fica fora da sincronização, e pela mesma razão: a lista mostra
-- só nome, tamanho e data, e o arquivo só desce quando alguém pede.
-- ------------------------------------------------------------

create table if not exists public.arquivos_extrato (
  id            text        primary key,
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  importacao_id text        not null default '',
  -- Sem chave estrangeira de propósito. O arquivo sobe no mesmo instante em
  -- que a importação acontece, e a conta pode ter nascido ali, segundos
  -- antes de a sincronização levá-la para o servidor: a chave recusava o
  -- arquivo por uma questão de ordem. Aqui conta_id é etiqueta, não
  -- vínculo — quem amarra o arquivo ao que ele gerou é importacao_id.
  conta_id      text        not null default '',
  nome          text        not null default '',
  tipo          text        not null default '',
  tamanho       integer     not null default 0 check (tamanho >= 0),
  conteudo      text        not null,
  criado_em     timestamptz not null default now()
);

create index if not exists idx_arquivos_user on public.arquivos_extrato (user_id, criado_em desc);
create index if not exists idx_arquivos_importacao on public.arquivos_extrato (importacao_id);

-- ------------------------------------------------------------
-- Segurança: mesma regra das outras tabelas
--
-- `force` porque aqui também vale para o dono da tabela: ninguém
-- alcança linha que não seja sua, nem por engano de código.
-- ------------------------------------------------------------

do $$
declare
  t text;
  tabelas text[] := array['instantaneos', 'arquivos_extrato'];
begin
  foreach t in array tabelas loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('drop policy if exists %I on public.%I', 'dono_' || t, t);
    execute format($p$
      create policy %I on public.%I
        for all to authenticated
        using (user_id = (select auth.uid()))
        with check (user_id = (select auth.uid()))
    $p$, 'dono_' || t, t);
  end loop;
end;
$$;

-- O projeto está com "Automatically expose new tables" desligado, então
-- tabela nova só entra na API com grant explícito. Estes são de olho no
-- que elas guardam: o dono lê, escreve e apaga as suas; o anônimo não
-- alcança nada.
grant select, insert, update, delete on public.instantaneos      to authenticated;
grant select, insert, update, delete on public.arquivos_extrato  to authenticated;
revoke all on table public.instantaneos     from anon;
revoke all on table public.arquivos_extrato from anon;

-- ------------------------------------------------------------
-- Pulso: a batida que prova atividade no banco
--
-- O plano gratuito pausa o projeto depois de uma semana sem
-- atividade. A ronda diária do GitHub Actions existe para evitar
-- isso, mas até aqui ela fazia uma leitura que o RLS recusa com
-- 401 — e pedido recusado é prova duvidosa de atividade; há
-- relatos de que leitura recusada não conta.
--
-- Esta função tira a dúvida: é uma escrita de verdade, mínima,
-- que carimba a hora numa linha só. O anônimo pode executá-la,
-- mas não alcança a tabela: ela não tem privilégio nenhum para
-- anon nem para authenticated, e ainda tem RLS ligada sem
-- política. Quem escreve é a função, com o dono dela.
--
-- Repare no "enable" sem "force": com force, nem o dono escapa
-- do RLS, e a própria função ficaria sem conseguir escrever.
-- Aqui a tranca é o privilégio, não a política.
--
-- Não há dado de ninguém nesta tabela. É um relógio.
-- ------------------------------------------------------------

create table if not exists public.pulso (
  id int primary key default 1 check (id = 1),
  em timestamptz not null default now()
);

insert into public.pulso (id, em) values (1, now())
  on conflict (id) do nothing;

alter table public.pulso enable row level security;

revoke all on table public.pulso from anon, authenticated;

create or replace function public.pulso_bater()
returns timestamptz
language sql
security definer
set search_path = public
as $$
  update public.pulso set em = now() where id = 1 returning em;
$$;

revoke all on function public.pulso_bater() from public;
grant execute on function public.pulso_bater() to anon, authenticated;

-- ------------------------------------------------------------
-- O carimbo da conta: qual é a alteração mais recente?
--
-- Responde em trinta bytes o que o download inteiro responderia em
-- centenas de kilobytes. O app guarda o carimbo da última sincronização;
-- vindo igual, ele pula a descida.
--
-- E serve para o contrário, que importa mais: um aparelho parado com uma
-- cópia velha descobre, antes de mandar, que o servidor andou — e adota o
-- que está lá em vez de empurrar o passado por cima do presente.
--
-- security invoker (o padrão) de propósito: assim a função enxerga só o
-- que o RLS deixa, e o max() não vaza o movimento de outra conta.
-- ------------------------------------------------------------

create or replace function public.carimbo_da_conta()
returns timestamptz
language sql
stable
set search_path = public
as $$
  select max(em) from (
    select max(atualizado_em) as em from public.perfis
    union all select max(atualizado_em) from public.contas
    union all select max(atualizado_em) from public.lancamentos
    union all select max(atualizado_em) from public.ativos
    union all select max(atualizado_em) from public.ativo_historico
    union all select max(atualizado_em) from public.clientes
    union all select max(atualizado_em) from public.servicos
    union all select max(atualizado_em) from public.pagamentos
    union all select max(atualizado_em) from public.parcelas
    union all select max(atualizado_em) from public.metas
    union all select max(atualizado_em) from public.orcamentos
    union all select max(atualizado_em) from public.empreendedor_registros
  ) t;
$$;

revoke all on function public.carimbo_da_conta() from public;
grant execute on function public.carimbo_da_conta() to authenticated;

-- ---------------------------------------------------------------------
-- Compartilhar partes do Empreendedor (o mesmo da migracao-15.sql)
-- ---------------------------------------------------------------------
create or replace function public.meu_email()
returns text
language sql
stable
security definer
set search_path = public, auth
as $$
  select lower(email) from auth.users where id = auth.uid()
$$;

revoke all on function public.meu_email() from public;
grant execute on function public.meu_email() to authenticated;

create table if not exists public.compartilhamentos (
  id              text        primary key,
  dono_id         uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  dono_nome       text        not null default '' check (length(dono_nome) <= 80),
  convidado_email text        not null check (length(convidado_email) between 3 and 200
                                              and convidado_email = lower(convidado_email)),
  convidado_id    uuid        references auth.users (id) on delete set null,
  -- As áreas compartilhadas: 'doces' e/ou 'uber'.
  areas           jsonb       not null default '[]'
                              check (jsonb_typeof(areas) = 'array' and jsonb_array_length(areas) between 1 and 4),
  situacao        text        not null default 'pendente'
                              check (situacao in ('pendente', 'aceito', 'recusado')),
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  unique (dono_id, convidado_email)
);

alter table public.compartilhamentos enable row level security;
alter table public.compartilhamentos force row level security;

-- O dono faz, muda e desfaz os convites dele. Não pode convidar a si mesmo.
drop policy if exists dono_compartilhamentos on public.compartilhamentos;
create policy dono_compartilhamentos on public.compartilhamentos
  for all to authenticated
  using (dono_id = (select auth.uid()))
  with check (dono_id = (select auth.uid())
              and convidado_email <> coalesce((select public.meu_email()), ''));

-- A convidada só lê o que foi feito para ela.
drop policy if exists convidado_le_compartilhamentos on public.compartilhamentos;
create policy convidado_le_compartilhamentos on public.compartilhamentos
  for select to authenticated
  using (convidado_id = (select auth.uid())
         or convidado_email = (select public.meu_email()));

revoke all on public.compartilhamentos from anon;
grant select, insert, update, delete on public.compartilhamentos to authenticated;

drop trigger if exists tg_atualizacao on public.compartilhamentos;
create trigger tg_atualizacao before update on public.compartilhamentos
  for each row execute function public.marcar_atualizacao();

-- De que área é cada tipo de registro.
create or replace function public.area_do_tipo(p_tipo text)
returns text
language sql
immutable
as $$
  select case
    when p_tipo like 'doce\_%' then 'doces'
    when p_tipo like 'uber\_%' then 'uber'
    when p_tipo like 'casa\_%' then 'casa'
    else ''
  end
$$;

-- Quem está logado aceitou um convite deste dono para esta área?
-- "security definer" para a regra da tabela de registros poder olhar os
-- convites sem cair nas regras da tabela de convites.
create or replace function public.compartilhado_comigo(p_dono uuid, p_tipo text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.compartilhamentos c
     where c.dono_id = p_dono
       and c.convidado_id = auth.uid()
       and c.situacao = 'aceito'
       and c.areas ? public.area_do_tipo(p_tipo)
  )
$$;

revoke all on function public.compartilhado_comigo(uuid, text) from public;
grant execute on function public.compartilhado_comigo(uuid, text) to authenticated;

-- Nas áreas aceitas, a convidada lê e edita os registros do dono — e só
-- grava linhas que continuam sendo do dono, daquela área.
drop policy if exists compartilhado_empreendedor_registros on public.empreendedor_registros;
create policy compartilhado_empreendedor_registros on public.empreendedor_registros
  for all to authenticated
  using (public.compartilhado_comigo(user_id, tipo))
  with check (public.compartilhado_comigo(user_id, tipo));

-- Aceitar ou recusar: muda só a situação e quem aceitou, e só num convite
-- feito para o e-mail de quem chama.
create or replace function public.responder_convite(p_id text, p_aceitar boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  achou integer;
begin
  update public.compartilhamentos
     set situacao = case when p_aceitar then 'aceito' else 'recusado' end,
         convidado_id = case when p_aceitar then auth.uid() else null end
   where id = p_id
     and convidado_email = public.meu_email()
     and auth.uid() is not null;
  get diagnostics achou = row_count;
  return achou > 0;
end;
$$;

revoke all on function public.responder_convite(text, boolean) from public;
grant execute on function public.responder_convite(text, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- Cofre da criptografia de ponta a ponta (o mesmo da migracao-19.sql)
-- ---------------------------------------------------------------------

create table if not exists public.cofre (
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  -- "<tabela>|<chave do registro>": o mesmo registro cai sempre na mesma linha.
  id            text        not null check (length(id) between 3 and 400),
  tabela        text        not null check (length(tabela) between 1 and 40),
  -- base64 de iv (12 bytes) + texto cifrado (AES-GCM, com o id como dado associado).
  dados         text        not null default '',
  excluido_em   timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists idx_cofre_tabela on public.cofre (user_id, tabela, id);

alter table public.cofre enable row level security;
alter table public.cofre force row level security;

drop policy if exists dono_cofre on public.cofre;
create policy dono_cofre on public.cofre
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on table public.cofre from anon;
grant select, insert, update, delete on public.cofre to authenticated;

drop trigger if exists tg_atualizacao on public.cofre;
create trigger tg_atualizacao before update on public.cofre
  for each row execute function public.marcar_atualizacao();

-- A chave mestra, embrulhada pela senha dos dados. Nulo = conta ainda sem cofre.
alter table public.perfis
  add column if not exists cofre jsonb;

-- O carimbo passa a olhar o cofre também: é por ele que um aparelho sabe
-- que outro mexeu.
create or replace function public.carimbo_da_conta()
returns timestamptz
language sql
stable
set search_path = public
as $$
  select max(em) from (
    select max(atualizado_em) as em from public.perfis
    union all select max(atualizado_em) from public.contas
    union all select max(atualizado_em) from public.lancamentos
    union all select max(atualizado_em) from public.ativos
    union all select max(atualizado_em) from public.ativo_historico
    union all select max(atualizado_em) from public.clientes
    union all select max(atualizado_em) from public.servicos
    union all select max(atualizado_em) from public.pagamentos
    union all select max(atualizado_em) from public.parcelas
    union all select max(atualizado_em) from public.metas
    union all select max(atualizado_em) from public.orcamentos
    union all select max(atualizado_em) from public.empreendedor_registros
    union all select max(atualizado_em) from public.cofre
  ) t;
$$;

revoke all on function public.carimbo_da_conta() from public;
grant execute on function public.carimbo_da_conta() to authenticated;

-- ---------------------------------------------------------------------
-- Backup na nuvem só cifrado (o mesmo da migracao-21.sql)
-- ---------------------------------------------------------------------

alter table public.instantaneos drop constraint if exists instantaneos_so_cifrado;
alter table public.instantaneos
  add constraint instantaneos_so_cifrado check (dados like 'cofre1:%') not valid;

-- (migracao-22.sql: apaga as cópias abertas antigas e valida a regra)
delete from public.instantaneos where dados not like 'cofre1:%';

alter table public.instantaneos validate constraint instantaneos_so_cifrado;

-- ---------------------------------------------------------------------
-- Staff: usuários cadastrados e ativos (o mesmo da migracao-23.sql)
-- ---------------------------------------------------------------------

create table if not exists public.atividade (
  user_id  uuid        primary key references auth.users (id) on delete cascade,
  visto_em timestamptz not null default now()
);
alter table public.atividade enable row level security;
-- Sem políticas: ninguém lê nem escreve direto. Só as funções abaixo.
revoke all on public.atividade from anon, authenticated;

create table if not exists public.staff (
  email_hash text primary key check (email_hash ~ '^[0-9a-f]{64}$')
);
alter table public.staff enable row level security;
revoke all on public.staff from anon, authenticated;

insert into public.staff (email_hash)
values ('79ea2468081f90f1639aa922f43111be1195017ce9a8475196e700975d807e93')
on conflict do nothing;

create or replace function public.sou_staff()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
      from auth.users u
      join public.staff s on s.email_hash = encode(sha256(convert_to(lower(u.email), 'UTF8')), 'hex')
     where u.id = auth.uid()
       and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.sou_staff() from public;

-- O app chama ao abrir (e ao voltar para ele). Grava só a hora, e no
-- máximo uma vez a cada 10 minutos. Devolve se a conta é staff, para o app
-- saber se mostra a linha em Mais.
create or replace function public.marcar_atividade()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return jsonb_build_object('staff', false);
  end if;
  insert into public.atividade (user_id, visto_em)
  values (auth.uid(), now())
  on conflict (user_id) do update
     set visto_em = excluded.visto_em
   where public.atividade.visto_em < now() - interval '10 minutes';
  return jsonb_build_object('staff', public.sou_staff());
end;
$$;
revoke all on function public.marcar_atividade() from public;
grant execute on function public.marcar_atividade() to authenticated;

-- Só números, nunca quem é quem. Para quem não é staff, recusa.
-- Ativa: a última abertura do app (ou o último login) nos últimos 7 dias.
create or replace function public.staff_resumo()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  r jsonb;
begin
  if not public.sou_staff() then
    raise exception 'só para a equipe do Finanz' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'cadastrados', count(*),
    'confirmados', count(*) filter (where u.email_confirmed_at is not null),
    'ativos_1',    count(*) filter (where greatest(a.visto_em, u.last_sign_in_at) >= now() - interval '1 day'),
    'ativos_7',    count(*) filter (where greatest(a.visto_em, u.last_sign_in_at) >= now() - interval '7 days'),
    'ativos_30',   count(*) filter (where greatest(a.visto_em, u.last_sign_in_at) >= now() - interval '30 days'),
    'novos_7',     count(*) filter (where u.created_at >= now() - interval '7 days'),
    'novos_30',    count(*) filter (where u.created_at >= now() - interval '30 days'),
    'com_senha',   (select count(*) from public.perfis p where p.cofre is not null),
    'agora',       now()
  ) into r
    from auth.users u
    left join public.atividade a on a.user_id = u.id
   where u.deleted_at is null;
  return r;
end;
$$;
revoke all on function public.staff_resumo() from public;
grant execute on function public.staff_resumo() to authenticated;

-- ---------------------------------------------------------------------
-- Desligar a contagem de atividade (o mesmo da migracao-24.sql)
-- ---------------------------------------------------------------------

alter table public.atividade alter column visto_em drop not null;
alter table public.atividade add column if not exists contar boolean not null default true;

drop function if exists public.marcar_atividade();

create or replace function public.marcar_atividade(p_contar boolean default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  ligada boolean;
begin
  if auth.uid() is null then
    return jsonb_build_object('staff', false, 'contar', true);
  end if;
  if p_contar is false then
    insert into public.atividade (user_id, visto_em, contar)
    values (auth.uid(), null, false)
    on conflict (user_id) do update set visto_em = null, contar = false;
  elsif p_contar is true then
    insert into public.atividade (user_id, visto_em, contar)
    values (auth.uid(), now(), true)
    on conflict (user_id) do update set visto_em = now(), contar = true;
  else
    insert into public.atividade (user_id, visto_em, contar)
    values (auth.uid(), now(), true)
    on conflict (user_id) do update
       set visto_em = excluded.visto_em
     where public.atividade.contar
       and (public.atividade.visto_em is null or public.atividade.visto_em < now() - interval '90 seconds');
  end if;
  select contar into ligada from public.atividade where user_id = auth.uid();
  return jsonb_build_object('staff', public.sou_staff(), 'contar', coalesce(ligada, true));
end;
$$;
revoke all on function public.marcar_atividade(boolean) from public;
grant execute on function public.marcar_atividade(boolean) to authenticated;

-- Quem desligou não entra nos ativos (nem pelo login) e aparece só como
-- um número: quantas contas pediram para não contar. "Agora" (migracao-27):
-- o app aberto avisa a cada 2 minutos; conta quem avisou nos últimos 5.
create or replace function public.staff_resumo()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  r jsonb;
begin
  if not public.sou_staff() then
    raise exception 'só para a equipe do Finanz' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'cadastrados', count(*),
    'confirmados', count(*) filter (where u.email_confirmed_at is not null),
    'ativos_agora', count(*) filter (where coalesce(a.contar, true) and a.visto_em >= now() - interval '5 minutes'),
    'ativos_1',    count(*) filter (where coalesce(a.contar, true) and greatest(a.visto_em, u.last_sign_in_at) >= now() - interval '1 day'),
    'ativos_7',    count(*) filter (where coalesce(a.contar, true) and greatest(a.visto_em, u.last_sign_in_at) >= now() - interval '7 days'),
    'ativos_30',   count(*) filter (where coalesce(a.contar, true) and greatest(a.visto_em, u.last_sign_in_at) >= now() - interval '30 days'),
    'sem_contar',  count(*) filter (where a.contar = false),
    'novos_7',     count(*) filter (where u.created_at >= now() - interval '7 days'),
    'novos_30',    count(*) filter (where u.created_at >= now() - interval '30 days'),
    'com_senha',   (select count(*) from public.perfis p where p.cofre is not null),
    'agora',       now()
  ) into r
    from auth.users u
    left join public.atividade a on a.user_id = u.id
   where u.deleted_at is null;
  return r;
end;
$$;
revoke all on function public.staff_resumo() from public;
grant execute on function public.staff_resumo() to authenticated;

-- ---------------------------------------------------------------------
-- Sem a senha dos dados, nada aberto no servidor (o mesmo da migracao-25.sql)
-- ---------------------------------------------------------------------

-- 1. Tabelas antigas: apaga e fecha.
-- Todas de uma vez (truncate): elas se apontam umas para as outras, e
-- apagar uma por uma esbarra nas chaves e nas regras entre elas.
do $$
declare
  t text;
  lista text := '';
begin
  foreach t in array array['contas', 'lancamentos', 'ativos', 'ativo_historico', 'clientes',
                           'servicos', 'pagamentos', 'parcelas', 'metas', 'orcamentos',
                           'categorias_extras', 'subcategorias_extras']
  loop
    if to_regclass('public.' || t) is not null then
      lista := lista || case when lista = '' then '' else ', ' end || format('public.%I', t);
      execute format('revoke all on public.%I from anon, authenticated', t);
    end if;
  end loop;
  if lista <> '' then
    execute 'truncate table ' || lista;
  end if;
end $$;

-- 2. perfis: só o id e o cofre carregam algo.
create or replace function public.perfil_sempre_neutro()
returns trigger
language plpgsql
as $$
begin
  new.nome := '';
  new.telefone := '';
  new.reserva_meses := 6;
  new.idade_atual := 30;
  new.idade_aposentadoria := 60;
  new.aporte_mensal := 0;
  new.rendimento_anual := 8;
  new.orcamento_geral := 0;
  new.objetivos := '{}';
  new.inflacao_anual := 4;
  new.retirada_anual := 4;
  new.meta_patrimonio := 0;
  new.conta_aposentadoria := null;
  new.reserva_ligada := true;
  new.reserva_conta := null;
  new.reserva_manual := 0;
  new.tipos_registro := '{}';
  new.regras_categoria := '{}'::jsonb;
  new.pares_ignorados := '[]'::jsonb;
  new.importacoes := '[]'::jsonb;
  new.propostas := '[]'::jsonb;
  new.revisados := '{}'::jsonb;
  new.taxas := '{}'::jsonb;
  new.negocio := '';
  new.contato := '';
  new.meta_economia := 20;
  new.ofertas_rf := '[]'::jsonb;
  return new;
end;
$$;

drop trigger if exists perfis_sempre_neutro on public.perfis;
create trigger perfis_sempre_neutro
  before insert or update on public.perfis
  for each row execute function public.perfil_sempre_neutro();

-- Passa o gatilho em todas as linhas: as abertas ficam neutras.
update public.perfis set nome = '';

-- 3. Arquivos de extrato: só cifrados.
delete from public.arquivos_extrato
 where not (conteudo like 'cofre1:%' or tipo = 'application/vnd.finanz.conferido');
alter table public.arquivos_extrato drop constraint if exists arquivos_extrato_so_cifrado;
alter table public.arquivos_extrato
  add constraint arquivos_extrato_so_cifrado
  check (conteudo like 'cofre1:%' or tipo = 'application/vnd.finanz.conferido') not valid;
alter table public.arquivos_extrato validate constraint arquivos_extrato_so_cifrado;

-- 4. Empreendedor: só o compartilhado cifrado.
delete from public.empreendedor_registros
 where not (dados ? 'c' and jsonb_typeof(dados -> 'c') = 'string');
alter table public.empreendedor_registros drop constraint if exists empreendedor_registros_so_cifrado;
alter table public.empreendedor_registros
  add constraint empreendedor_registros_so_cifrado
  check (dados ? 'c' and jsonb_typeof(dados -> 'c') = 'string') not valid;
alter table public.empreendedor_registros validate constraint empreendedor_registros_so_cifrado;

-- 5. O carimbo olha só o que continua em uso.
create or replace function public.carimbo_da_conta()
returns timestamptz
language sql
stable
set search_path = public
as $$
  select max(em) from (
    select max(atualizado_em) as em from public.perfis
    union all select max(atualizado_em) from public.empreendedor_registros
    union all select max(atualizado_em) from public.cofre
  ) t;
$$;
revoke all on function public.carimbo_da_conta() from public;
grant execute on function public.carimbo_da_conta() to authenticated;


-- Link do cliente: o que ele vê, cifrado (a chave só no link, depois do #),
-- e a função que entrega uma linha pelo id (o mesmo da migracao-26.sql).

create table if not exists public.links_cliente (
  id            text        primary key check (id ~ '^[A-Za-z0-9_-]{20,40}$'),
  user_id       uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  dados         text        not null check (dados like 'link1:%' and length(dados) < 500000),
  atualizado_em timestamptz not null default now()
);
alter table public.links_cliente enable row level security;
revoke all on public.links_cliente from anon, authenticated;
grant select, insert, update, delete on public.links_cliente to authenticated;

drop policy if exists links_cliente_dono on public.links_cliente;
create policy links_cliente_dono on public.links_cliente
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create or replace function public.ver_link_cliente(p_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object('dados', l.dados, 'atualizado_em', l.atualizado_em)
    from public.links_cliente l
   where l.id = p_id;
$$;
revoke all on function public.ver_link_cliente(text) from public;
grant execute on function public.ver_link_cliente(text) to anon, authenticated;
