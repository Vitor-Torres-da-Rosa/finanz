-- Migração 28: pagamento parcial de fatura
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê: a partir da 5.135.0 a fatura do cartão pode ser paga em partes.
-- A parte que a própria pessoa pagou é uma saída de uma conta dela, e
-- paga_fatura diz de qual fatura ("idDoCartão|AAAA-MM"). A parte que outra
-- pessoa pagou não passa por conta nenhuma e fica no próprio cartão, em
-- pagos_por_outros (nome, valor, data e a fatura).
--
-- Sem estas colunas o app continua funcionando: ele envia sem elas e o
-- pagamento parcial fica só no aparelho (quem usa a senha dos dados não
-- depende delas, porque tudo vai cifrado no cofre).

alter table public.lancamentos
  add column if not exists paga_fatura text not null default '';

comment on column public.lancamentos.paga_fatura is
  'Pagamento parcial de fatura: "idDoCartão|AAAA-MM" da fatura que esta saída ajudou a pagar. Vazio quando não paga fatura nenhuma.';

alter table public.contas
  add column if not exists pagos_por_outros jsonb not null default '[]'::jsonb;

comment on column public.contas.pagos_por_outros is
  'Cartão de crédito: partes de faturas pagas por outra pessoa, [{id, fatura, nome, valor, data}].';
