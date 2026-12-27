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
