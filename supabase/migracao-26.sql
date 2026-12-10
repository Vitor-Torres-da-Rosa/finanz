-- Migração 26: link do cliente (pagamentos recebidos)
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê (pedido do Vitor em 10/12/2026): mandar ao cliente um link onde
-- ele vê, sem conta e sem senha, as datas e os pagamentos que já fez (e o
-- que mais o Vitor deixar ligado).
--
-- Como fica guardado: uma linha por link, com o que o cliente vê CIFRADO
-- (AES-GCM 256) no aparelho do dono. A chave vai só no próprio link, depois
-- do "#", e o navegador não manda essa parte para servidor nenhum. O banco
-- guarda texto que não consegue ler, como no cofre.
--
-- Quem lê: o dono, pelas próprias linhas (RLS). O cliente, só pela função
-- ver_link_cliente(id), que devolve UMA linha pelo id. Não dá para listar
-- os links nem descobrir os dos outros: o id tem 22 caracteres aleatórios.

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
