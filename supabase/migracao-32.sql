-- Migração 32: foto no chat e regras por canal
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê: a partir da 5.146.0 o chat lê foto de nota. Quando não acha o
-- valor, manda o TEXTO lido da foto (sem cabeçalho da loja, sem CPF/nome,
-- todo número virando 0) para a Claude ensinar onde fica o valor naquele
-- tipo de nota: a regra 'imagem' guarda o rótulo ("vlr liquido").
-- E as regras passam a dizer onde valem: no app, no WhatsApp ou nos dois.

alter table public.conversa_nao_entendidas
  add column if not exists texto_imagem text not null default '';

alter table public.conversa_nao_entendidas
  drop constraint if exists conversa_nao_entendidas_texto_imagem_tamanho;
alter table public.conversa_nao_entendidas
  add constraint conversa_nao_entendidas_texto_imagem_tamanho check (char_length(texto_imagem) <= 2000);

comment on column public.conversa_nao_entendidas.texto_imagem is
  'Texto lido de uma foto que o chat não soube ler, anonimizado no aparelho. A foto não sai do aparelho.';

alter table public.conversa_regras
  drop constraint if exists conversa_regras_intencao_check;
alter table public.conversa_regras
  add constraint conversa_regras_intencao_check
  check (intencao in ('gasto', 'recebimento', 'saldo', 'fatura', 'devedores', 'gastos', 'texto', 'imagem', 'fora'));

alter table public.conversa_regras
  add column if not exists canal text not null default 'todos';

alter table public.conversa_regras
  drop constraint if exists conversa_regras_canal_check;
alter table public.conversa_regras
  add constraint conversa_regras_canal_check check (canal in ('todos', 'app', 'whatsapp'));

comment on column public.conversa_regras.canal is
  'Onde a regra vale: todos, app (dentro do Finanz) ou whatsapp.';

-- Advertências e bloqueio do chat (pedido de 27/12/2026): a contagem fica
-- aqui, não no aparelho, para apagar os dados do navegador ou trocar de
-- celular não tirar o bloqueio. A pessoa só LÊ a própria linha; quem soma
-- e calcula o bloqueio é registrar_advertencia() (10 min, 1 h, 24 h). A
-- linha some quando o bloqueio acabou e passaram 30 dias sem advertência.

create table if not exists public.conversa_punicoes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  avisos integer not null default 0,
  ate timestamptz not null default now(),
  ultimo timestamptz not null default now()
);

alter table public.conversa_punicoes enable row level security;

drop policy if exists "ver a própria contagem" on public.conversa_punicoes;
create policy "ver a própria contagem" on public.conversa_punicoes
  for select to authenticated
  using (user_id = auth.uid());

comment on table public.conversa_punicoes is
  'Advertências do chat do Finanz por mensagens fora do assunto e até quando o chat fica bloqueado. Temporário: some 30 dias depois da última advertência, com o bloqueio já vencido.';

create or replace function public.registrar_advertencia()
returns table (avisos integer, ate timestamptz)
language plpgsql
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  u uuid := auth.uid();
  n integer;
  fim timestamptz;
begin
  if u is null then
    raise exception 'precisa estar logado';
  end if;
  delete from public.conversa_punicoes p
    where p.ultimo < now() - interval '30 days' and p.ate < now();
  insert into public.conversa_punicoes as p (user_id, avisos, ate, ultimo)
    values (u, 1, now(), now())
    on conflict (user_id) do update set avisos = p.avisos + 1, ultimo = now()
    returning p.avisos into n;
  fim := now() + case
    when n <= 1 then interval '0'
    when n = 2 then interval '10 minutes'
    when n = 3 then interval '1 hour'
    else interval '24 hours' end;
  update public.conversa_punicoes p set ate = fim where p.user_id = u;
  return query select n, fim;
end;
$$;

revoke all on function public.registrar_advertencia() from public, anon;
grant execute on function public.registrar_advertencia() to authenticated;
