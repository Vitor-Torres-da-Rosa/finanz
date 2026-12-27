-- Migração 33: permissões das tabelas do chat
--
-- Rode este arquivo no SQL Editor de um projeto que já existe, ou deixe o
-- agendamento "Aplicar migrações no Supabase" rodar por você. Pode ser
-- rodado mais de uma vez sem quebrar nada.
--
-- Por quê: as migrações 30, 31 e 32 criaram as tabelas com RLS, mas sem a
-- permissão básica (GRANT) para o app. Sem ela, o app não conseguia mandar
-- a frase que o chat não entendeu, nem ler as regras ensinadas. O RLS
-- continua decidindo o resto: cada pessoa só insere as próprias frases e só
-- vê a própria contagem de advertências.

grant insert on public.conversa_nao_entendidas to authenticated;
grant select on public.conversa_regras to anon, authenticated;
grant select on public.conversa_punicoes to authenticated;
