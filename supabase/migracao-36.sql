-- Migração 36: interesse nos recursos do Finanz PRO
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê (pedido de 27/12/2026): cada recurso da aba Finanz PRO tem
-- "ver detalhes". Cada toque conta aqui, e o Staff mostra em quais
-- recursos as pessoas estão interessadas (quantas pessoas e quantos
-- toques). Só números: o Staff não vê quem tocou.
--
-- Segurança: RLS ligado e sem regra nenhuma, então ninguém lê nem escreve
-- direto. Só as duas funções abaixo mexem na tabela: uma marca o interesse
-- da própria pessoa; a outra só responde para staff.

create table if not exists public.pro_interesse (
  user_id uuid not null references auth.users(id) on delete cascade,
  recurso text not null check (char_length(recurso) <= 40),
  cliques integer not null default 1,
  primeiro timestamptz not null default now(),
  ultimo timestamptz not null default now(),
  primary key (user_id, recurso)
);
alter table public.pro_interesse enable row level security;

create or replace function public.marcar_interesse_pro(p_recurso text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  if p_recurso not in ('app', 'fotos', 'whatsapp', 'avisos', 'cobrar', 'resumo', 'assinar') then return; end if;
  insert into public.pro_interesse (user_id, recurso) values (auth.uid(), p_recurso)
  on conflict (user_id, recurso) do update set cliques = pro_interesse.cliques + 1, ultimo = now();
end;
$$;
revoke all on function public.marcar_interesse_pro(text) from public;
grant execute on function public.marcar_interesse_pro(text) to authenticated;

create or replace function public.staff_interesse_pro()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.sou_staff() then
    raise exception 'só para a equipe do Finanz' using errcode = '42501';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('recurso', recurso, 'pessoas', pessoas, 'cliques', cliques, 'ultimo', ultimo) order by pessoas desc, cliques desc)
      from (select recurso, count(*) as pessoas, sum(cliques) as cliques, max(ultimo) as ultimo
              from public.pro_interesse group by recurso) x
  ), '[]'::jsonb);
end;
$$;
revoke all on function public.staff_interesse_pro() from public;
grant execute on function public.staff_interesse_pro() to authenticated;
