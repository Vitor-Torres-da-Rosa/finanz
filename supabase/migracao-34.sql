-- Migração 34: respostas revisadas no chat ("Reavaliar")
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê (pedido de 27/12/2026): cada resposta do chat ganhou o botão
-- "Reavaliar". A frase volta para a Claude revisar e ensinar a resposta
-- certa. Uma regra revisada precisa valer ANTES do que o app já respondia
-- sozinho (senão o erro se repete): é o "antes". E o app precisa saber
-- que a regra mudou depois do pedido: é o "atualizado_em".

alter table public.conversa_regras add column if not exists antes boolean not null default false;
alter table public.conversa_regras add column if not exists atualizado_em timestamptz not null default now();
