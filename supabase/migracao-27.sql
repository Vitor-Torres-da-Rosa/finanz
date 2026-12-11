-- Migração 27: "Ativos agora" no painel Staff
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê (pedido do Vitor em 11/12/2026): ver quantas pessoas estão com o
-- app aberto agora. O app, aberto e na tela, avisa o servidor a cada 2
-- minutos (só a hora da última vez, como antes). "Agora" = avisou nos
-- últimos 5 minutos. Antes o servidor só regravava a hora a cada 10
-- minutos; passa a regravar a cada 2.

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
