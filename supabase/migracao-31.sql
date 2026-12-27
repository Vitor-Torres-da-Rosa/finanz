-- Migração 31: regras que a Claude ensina ao chat, e o aviso na hora
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê: a partir da 5.145.0, quando o "Conversar com o Finanz" não sabe
-- responder, a frase (anonimizada) entra em conversa_nao_entendidas. Este
-- arquivo faz o banco avisar o GitHub na mesma hora (repositório privado
-- finanz-aprendizado); a Claude é acordada, ensina a regra, e a regra entra
-- em conversa_regras. O app, que está esperando, lê a regra e responde.
-- Cada coisa é ensinada uma vez: depois o app responde sozinho.
--
-- Segurança:
-- - conversa_regras só tem regras genéricas (nenhum dado de pessoa). Todo
--   mundo pode LER; ninguém escreve pelo app (só o token de administração).
-- - O aviso usa um token do GitHub guardado no Vault do Supabase com o nome
--   'github_aviso'. Ele é colocado pelo painel, nunca neste arquivo. Sem ele,
--   o aviso simplesmente não sai e a passada de hora em hora ensina.

create table if not exists public.conversa_regras (
  id uuid primary key default gen_random_uuid(),
  palavras text not null unique check (char_length(palavras) between 1 and 120),
  intencao text not null check (intencao in ('gasto', 'recebimento', 'saldo', 'fatura', 'devedores', 'gastos', 'texto')),
  resposta text not null default '' check (char_length(resposta) <= 1200),
  categoria text not null default '',
  subcategoria text not null default '',
  criado_em timestamptz not null default now()
);

alter table public.conversa_regras enable row level security;

drop policy if exists "todos leem as regras do chat" on public.conversa_regras;
create policy "todos leem as regras do chat" on public.conversa_regras
  for select to anon, authenticated
  using (true);

comment on table public.conversa_regras is
  'Regras genéricas do chat do Finanz, ensinadas pela Claude a partir das frases não entendidas. Leitura para todos; escrita só pelo token de administração.';

create extension if not exists pg_net with schema extensions;

create or replace function public.avisar_frase_nova()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  token text;
begin
  begin
    select decrypted_secret into token from vault.decrypted_secrets where name = 'github_aviso' limit 1;
  exception when others then
    token := null;
  end;
  if token is null or token = '' then
    return new;
  end if;
  begin
    perform net.http_post(
      url := 'https://api.github.com/repos/Vitor-Torres-da-Rosa/finanz-aprendizado/dispatches',
      body := jsonb_build_object('event_type', 'frase-nova'),
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || token,
        'Accept', 'application/vnd.github+json',
        'User-Agent', 'finanz-aviso',
        'Content-Type', 'application/json'
      )
    );
  exception when others then
    null; -- o aviso nunca pode impedir a frase de ser guardada
  end;
  return new;
end;
$$;

revoke all on function public.avisar_frase_nova() from public, anon, authenticated;

drop trigger if exists avisar_frase_nova on public.conversa_nao_entendidas;
create trigger avisar_frase_nova
  after insert on public.conversa_nao_entendidas
  for each row execute function public.avisar_frase_nova();
