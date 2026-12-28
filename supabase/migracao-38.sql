-- Migração 38: intenções novas nas regras do chat
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê (pedido de 28/12/2026): o chat passou a responder sozinho, com o
-- número, perguntas sobre a receber, recebimentos, metas, orçamento,
-- investimentos, resumo, dívidas, maior gasto e pagamentos de clientes, e
-- a fazer transferência entre contas. Para a Claude ensinar um jeito novo
-- de perguntar e a resposta continuar sendo o número (e não um texto
-- fixo), a regra precisa poder apontar para essas respostas. Só amplia a
-- lista de valores aceitos; nenhuma regra muda.

alter table public.conversa_regras
  drop constraint if exists conversa_regras_intencao_check;
alter table public.conversa_regras
  add constraint conversa_regras_intencao_check
  check (intencao in ('gasto', 'recebimento', 'saldo', 'fatura', 'devedores', 'gastos', 'texto', 'imagem', 'fora',
                      'receber', 'recebimentos', 'metas', 'orcamento', 'investimentos', 'resumo', 'dividas',
                      'maiorgasto', 'pagamentos', 'transferencia', 'ajuda'));
