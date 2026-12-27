-- Migração 35: pedidos do staff para a Claude (botão do robô)
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê (pedido de 27/12/2026): a conta staff tem um botão com o robô do
-- Finanz. Ali o Vitor escreve o que é para corrigir e mostra a tela (toda
-- ou riscando uma parte). O pedido entra aqui e o servidor avisa o
-- repositório finanz-aprendizado, que leva o pedido até a Claude.
--
-- Segurança: RLS ligado. Só quem é staff (sou_staff, migração 23) insere,
-- e só em nome próprio. Ninguém lê pelo app: quem lê é o workflow, com o
-- token do projeto, e ele apaga a linha depois de copiar.

create table if not exists public.pedidos_staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  texto text not null default '' check (char_length(texto) <= 4000),
  imagem text not null default '' check (char_length(imagem) <= 3000000),
  contexto jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now()
);
alter table public.pedidos_staff enable row level security;

drop policy if exists pedidos_staff_inserir on public.pedidos_staff;
create policy pedidos_staff_inserir on public.pedidos_staff
  for insert to authenticated
  with check (user_id = auth.uid() and public.sou_staff());

grant insert on public.pedidos_staff to authenticated;
-- A regra acima chama sou_staff() como a própria pessoa. Ela só responde
-- "esta conta é staff?" sobre quem pergunta (o app já recebe isso do
-- marcar_atividade), então pode ser chamada por quem está logado.
grant execute on function public.sou_staff() to authenticated;

create or replace function public.avisar_pedido_staff()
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
      body := jsonb_build_object('event_type', 'pedido-staff'),
      headers := jsonb_build_object(
        'Authorization', 'Bearer ' || token,
        'Accept', 'application/vnd.github+json',
        'User-Agent', 'finanz-aviso',
        'Content-Type', 'application/json'
      )
    );
  exception when others then
    null; -- o aviso nunca pode impedir o pedido de ser guardado
  end;
  return new;
end;
$$;
revoke all on function public.avisar_pedido_staff() from public;

drop trigger if exists avisar_pedido_staff on public.pedidos_staff;
create trigger avisar_pedido_staff
  after insert on public.pedidos_staff
  for each row execute function public.avisar_pedido_staff();
