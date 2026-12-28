-- Migração 37: a lista nova de recursos do Finanz PRO
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê (pedido de 27/12/2026): a aba PRO virou a tabela Free × PRO com
-- 9 recursos. A função que conta o interesse passa a aceitar os nomes
-- novos (os antigos continuam valendo, para quem ainda tem o app antigo).

create or replace function public.marcar_interesse_pro(p_recurso text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then return; end if;
  if p_recurso not in ('app', 'fotos', 'whatsapp', 'avisos', 'cobrar', 'resumo', 'previsao', 'graficos', 'suporte', 'novidades', 'assinar') then return; end if;
  insert into public.pro_interesse (user_id, recurso) values (auth.uid(), p_recurso)
  on conflict (user_id, recurso) do update set cliques = pro_interesse.cliques + 1, ultimo = now();
end;
$$;
revoke all on function public.marcar_interesse_pro(text) from public;
grant execute on function public.marcar_interesse_pro(text) to authenticated;
