-- Migração 30: frases que o chat não entendeu
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê: a partir da 5.145.0 o "Conversar com o Finanz" manda para cá o
-- que não entendeu, já sem nomes de contas e clientes, sem números e sem
-- valores ("aquela parada do [cliente] de 000"). Uma vez por dia essas
-- frases são lidas para ensinar regras novas ao chat e depois apagadas.
--
-- Segurança: cada pessoa só consegue INSERIR frases com o próprio
-- user_id. Ninguém lê pelo app: não há política de leitura, então só o
-- token de administração (o do agendamento) enxerga a tabela.

create table if not exists public.conversa_nao_entendidas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  frase text not null check (char_length(frase) between 1 and 200),
  criado_em timestamptz not null default now()
);

alter table public.conversa_nao_entendidas enable row level security;

drop policy if exists "inserir as próprias frases" on public.conversa_nao_entendidas;
create policy "inserir as próprias frases" on public.conversa_nao_entendidas
  for insert to authenticated
  with check (user_id = auth.uid());

create index if not exists conversa_nao_entendidas_criado_em
  on public.conversa_nao_entendidas (criado_em);

comment on table public.conversa_nao_entendidas is
  'Frases que o chat do Finanz não entendeu, anonimizadas no aparelho. Lidas uma vez por dia para ensinar o chat e apagadas em seguida.';
