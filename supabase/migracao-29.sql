-- Migração 29: parcela adiada
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê: a partir desta versão o cliente pode pedir mais prazo ("Cliente
-- não pagou" → "Adiar a parcela"). A parcela fica como não paga no mês
-- dela e o que faltava nela vira uma parcela nova no fim do combinado.
-- adiada_em guarda o dia em que ela foi adiada; vazio, ela não foi.
--
-- Sem esta coluna o app continua funcionando: ele envia sem ela e a
-- marcação de adiada fica só no aparelho (quem usa a senha dos dados não
-- depende dela, porque tudo vai cifrado no cofre). A conta do combinado
-- não muda, porque a parcela adiada também fica com quitada_em.

alter table public.parcelas
  add column if not exists adiada_em date;

comment on column public.parcelas.adiada_em is
  'Dia em que a parcela foi adiada: fica como não paga no mês dela e o valor foi para uma parcela nova no fim do combinado. Nulo quando não foi adiada.';
