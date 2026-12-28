// Jeitos diferentes de perguntar a mesma coisa no chat do Finanz (pedido de
// 28/12/2026). Cada grupo tem o que a resposta final precisa ter (espera) e,
// quando for lançamento, o valor certo. Os dados são os de
// chat-simulacao.mjs (hoje 27/12/2026; Nubank, Carteira, Inter,
// Cartão C6; clientes Cliente Exemplo e Maria Exemplo).
//
// Escreva as frases como uma pessoa escreveria: sem acento, com gíria, com
// erro de digitação, com "por favor", em ordem diferente.

const LANCAR = /^Lançar assim\?/;
const v = (f, valor) => ({ f, valor });

export const grupos = [
  { grupo: 'saudação', espera: /Pode escrever do seu jeito|Sou o Finanz/, frases: [
    'oi', 'olá', 'ola', 'oii', 'oie', 'opa', 'bom dia', 'boa tarde', 'boa noite', 'e aí', 'eai', 'menu', 'ajuda', 'socorro',
    'o que você faz?', 'o que vc faz', 'como funciona', 'me ajuda', 'oi finanz', 'bom dia finanz', 'oi tudo bem?', 'tudo bem?',
    'quem é você?', 'o que posso te perguntar?', 'comandos', 'como te uso', 'Oi!', 'bom diaa', 'iae', 'salve'] },

  { grupo: 'agradecimento', espera: /Por nada/, frases: [
    'obrigado', 'obrigada', 'valeu', 'vlw', 'brigado', 'obg', 'muito obrigado', 'valeu demais', 'show', 'top', 'beleza',
    'perfeito', 'ok obrigado', 'tmj', 'obrigado!!', 'valeu finanz', 'massa', 'brigadão'] },

  { grupo: 'lançar gasto', tipo: 'saida', espera: LANCAR, nao: /Receita/, frases: [
    v('gastei 50 de gasolina', '50,00'), v('gastei 50 reais de gasolina', '50,00'), v('gastei R$ 50 com gasolina', '50,00'),
    v('gasolina 50', '50,00'), v('50 de gasolina', '50,00'), v('abasteci 50', '50,00'), v('coloquei 50 de gasolina', '50,00'),
    v('paguei 120 no mercado', '120,00'), v('fui no mercado e gastei 120', '120,00'), v('mercado 120,50', '120,50'),
    v('compras do mercado 120', '120,00'), v('comprei pão 8 reais', '8,00'), v('paguei a conta de luz 180', '180,00'),
    v('conta de luz 180', '180,00'), v('paguei 1.200 de aluguel', '1.200,00'), v('aluguel 1200', '1.200,00'),
    v('gastei dois mil no conserto do carro', '2.000,00'), v('gastei 2 mil no mecânico', '2.000,00'), v('torrei 80 no bar', '80,00'),
    v('saiu 35 do uber', '35,00'), v('uber 35 ontem', '35,00'), v('pedi um ifood de 45', '45,00'), v('ifood 45', '45,00'),
    v('almoço 28,90', '28,90'), v('lanche 15', '15,00'), v('farmácia 60', '60,00'), v('remédio 60 na farmácia', '60,00'),
    v('paguei 99,90 da internet', '99,90'), v('netflix 39,90', '39,90'), v('comprei um tênis de 300 no cartão', '300,00'),
    v('gastei 300 no cartão c6 numa roupa', '300,00'), v('cortei o cabelo 40', '40,00'), v('barbeiro 40', '40,00'),
    v('academia 100', '100,00'), v('gastei cinquenta reais de lanche', '50,00'), v('gastei 50 conto de gasolina', '50,00'),
    v('gastei 50 pila no bar', '50,00'), v('50 pila de cerveja', '50,00'), v('paguei 200 de pix pro encanador', '200,00'),
    v('fiz um pix de 200 pro pedreiro', '200,00'), v('comprei 3 coxinhas por 15', '15,00'),
    v('gastei 50 ontem de gasolina na carteira', '50,00'), v('gasto de 50 na padaria', '50,00'),
    v('despesa de 50 com estacionamento', '50,00'), v('estacionamento 12', '12,00'), v('pedágio 8,50', '8,50'),
    v('pagei 50 de gasolina', '50,00'), v('gastei 50,00 em gasolina', '50,00'), v('Gastei R$50 de gasolina!!', '50,00'),
    v('gastei 1500 no dentista', '1.500,00'), v('paguei o boleto da escola 800', '800,00'), v('mensalidade da faculdade 950', '950,00'),
    v('comprei ração pro cachorro 120', '120,00'), v('presente da minha mãe 150', '150,00'), v('gastei 25 no uber', '25,00'),
    v('paguei 70 de água', '70,00'), v('gastei 15 de café', '15,00'), v('comprei um sorvete de 12', '12,00'),
    v('gastei 200 reais no shopping', '200,00'), v('paguei o gás 120', '120,00'), v('botijão de gás 120', '120,00'),
    v('gastei 60 na pizza', '60,00'), v('pizza 60', '60,00'), v('gastei 30 com o corte de cabelo', '30,00'),
    v('gastei 4 mil e 500 na moto', '4.500,00'), v('gastei 1,5 mil no conserto', '1.500,00'), v('gastei 0,50 na bala', '0,50')] },

  { grupo: 'lançar recebimento', tipo: 'entrada', espera: LANCAR, nao: /Despesa/, frases: [
    v('recebi 1500 de salário', '1.500,00'), v('caiu o salário 3000', '3.000,00'), v('salário 3000', '3.000,00'),
    v('recebi 200 no pix', '200,00'), v('caiu 200 no pix', '200,00'), v('entrou 2 mil na conta', '2.000,00'), v('ganhei 50', '50,00'),
    v('ganhei 50 de gorjeta', '50,00'), v('vendi um celular por 800', '800,00'), v('vendi meu celular 800', '800,00'),
    v('recebi 300 de um freela', '300,00'), v('me pagaram 300 do freela', '300,00'), v('recebi reembolso de 80', '80,00'),
    v('recebi 1.250,75 do trabalho', '1.250,75'), v('recebi quinhentos reais', '500,00'), v('minha mãe me mandou 100', '100,00'),
    v('recebi 150 de uber', '150,00'), v('fiz 230 no uber hoje', '230,00'), v('recebi 100 de pix da minha mãe', '100,00'),
    v('entrou 450 de comissão', '450,00'), v('recebi 13º 2500', '2.500,00'), v('caiu 80 de cashback', '80,00'),
    v('recebi 600 de aluguel do apartamento', '600,00'), v('ganhei 1000 de bônus', '1.000,00'), v('recebi 50 reais', '50,00')] },

  { grupo: 'transferência', espera: /^Transferir/, frases: [
    v('transferi 200 da nubank pra carteira', '200,00'), v('passei 200 do nubank para o inter', '200,00'),
    v('mandei 100 do inter pro nubank', '100,00'), v('tirei 50 do nubank pra carteira', '50,00'), v('saquei 100', '100,00'),
    v('saquei 100 no caixa eletrônico', '100,00'), v('transferência de 300 do nubank pro inter', '300,00'),
    v('movi 500 pra conta do inter', '500,00'), v('transferi 80 do inter para a carteira', '80,00'),
    v('depositei 100 no nubank', '100,00'), v('coloquei 200 da carteira no nubank', '200,00')] },

  { grupo: 'saldo', espera: /^Saldo de hoje:.*Total: R\$ 6\.755,00/, frases: [
    'saldo', 'qual meu saldo', 'quanto tenho', 'quanto eu tenho?', 'quanto tenho na conta', 'meu saldo', 'saldo total',
    'quanto tenho de dinheiro', 'tenho quanto?', 'quanto dinheiro eu tenho', 'mostra meu saldo', 'ver saldo', 'saldo atual',
    'como está meu saldo', 'qual é o meu saldo hoje?', 'quanto sobrou na conta', 'qnt tenho', 'qto tenho', 'meu dinheiro',
    'quanto tenho em conta', 'saldo das contas', 'quanto tem nas minhas contas', 'saldo pfv', 'me fala meu saldo'] },

  { grupo: 'saldo de uma conta', espera: /^Saldo de /, frases: [
    { f: 'saldo do nubank', espera: /^Saldo de Nubank hoje: R\$ 6\.120,00/ }, { f: 'quanto tem no inter', espera: /^Saldo de Inter hoje: R\$ 500,00/ },
    { f: 'quanto tenho na carteira', espera: /^Saldo de Carteira hoje: R\$ 135,00/ }, { f: 'saldo da nubank', espera: /Nubank/ },
    { f: 'quanto tenho no nubank?', espera: /Nubank/ }, { f: 'qual o saldo do inter', espera: /Inter/ },
    { f: 'quanto dinheiro tenho na carteira', espera: /Carteira/ }, { f: 'quanto tenho em dinheiro vivo', espera: /Carteira/ }] },

  { grupo: 'fatura', espera: /^Fatura/, frases: [
    'fatura', 'qual a fatura', 'quanto tá a fatura', 'quanto está minha fatura', 'fatura do c6', 'quanto devo no cartão',
    'quanto tá o cartão', 'valor da fatura', 'minha fatura', 'fatura do cartão', 'quanto vou pagar de cartão',
    'quanto ta a fatura do c6?', 'fatura atual', 'quanto tenho de fatura', 'quanto deu a fatura',
    { f: 'quando vence a fatura', espera: /vence/ }, { f: 'qual o vencimento do cartão', espera: /vence/ }] },

  { grupo: 'quem me deve', espera: /clientes? em atraso|Ninguém está em atraso/, frases: [
    'quem me deve', 'quem me deve?', 'quem tá me devendo', 'quem está atrasado', 'clientes atrasados', 'quem não pagou',
    'quem ainda não me pagou', 'lista de devedores', 'quem está em atraso', 'quem deve pra mim', 'tem alguém me devendo?',
    'clientes em atraso', 'quem tá devendo', 'quem me deve dinheiro', 'devedores', 'quem atrasou'] },

  { grupo: 'quanto um cliente deve', espera: /^Cliente Exemplo te deve R\$ 2\.000,00 no total/, frases: [
    'quanto o cliente exemplo me deve', 'cliente exemplo me deve quanto?', 'quanto o cliente exemplo está devendo',
    'quanto falta o cliente exemplo pagar', 'o cliente exemplo deve quanto?', 'qual a dívida do cliente exemplo',
    'quanto o cliente exemplo ainda deve', 'quanto falta receber do cliente exemplo', 'cliente exemplo tá devendo quanto',
    'saldo devedor do cliente exemplo', { f: 'quanto o exemplo me deve', espera: /^Achei 2 clientes/ }, 'Quanto o Cliente Exemplo me deve no total?',
    'quanto me deve o cliente exemplo', 'o cliente exemplo me deve muito?', 'cliente exemplo deve quanto pra mim',
    { f: 'quanto a maria me deve', espera: /^Maria Exemplo te deve R\$ 600,00/ }] },

  { grupo: 'próxima parcela de um cliente', espera: /próxima.*(30\/12\/2026|10\/01\/2027)|10\/01\/2027/, frases: [
    'quando o cliente exemplo paga a próxima?', 'qual a próxima parcela do cliente exemplo', 'quando vence a parcela do cliente exemplo',
    { f: 'quando a maria paga', espera: /30\/12\/2026/ }, { f: 'quantas parcelas faltam do cliente exemplo', espera: /4 parcelas/ },
    { f: 'quantas parcelas a maria ainda tem', espera: /2 parcelas/ }] },

  { grupo: 'a receber', espera: /receber/i, frases: [
    { f: 'quanto vou receber esse mês', espera: /R\$ 300,00/ }, { f: 'quanto tenho a receber', espera: /R\$ 2\.600,00/ },
    { f: 'o que tenho pra receber', espera: /R\$ 2\.600,00/ }, { f: 'quanto falta receber', espera: /R\$ 2\.600,00/ },
    { f: 'quanto vou receber', espera: /R\$ 2\.600,00/ }, { f: 'a receber', espera: /R\$ 2\.600,00/ },
    { f: 'quem vai me pagar esse mês', espera: /Maria Exemplo/ }, { f: 'previsão de recebimentos', espera: /R\$ 2\.600,00/ },
    { f: 'quanto vou receber mês que vem', espera: /janeiro/i }] },

  { grupo: 'gastos do mês', espera: /^Em dezembro/, frases: [
    'quanto gastei', 'quanto gastei esse mês', 'gastos do mês', 'meus gastos', 'quanto eu gastei em dezembro', 'despesas do mês',
    'quanto saiu esse mês', 'total de gastos', 'gastei quanto esse mês?', 'mostra meus gastos', 'onde eu mais gastei',
    'com o que eu mais gastei', 'qnt gastei', 'quanto foi meus gastos', 'gastos de dezembro', 'quanto eu já gastei'] },

  { grupo: 'gastos de uma categoria', espera: /^Em dezembro, com/, frases: [
    { f: 'quanto gastei com mercado', espera: /com Mercado: R\$ 300,00/ }, { f: 'quanto gastei de mercado esse mês', espera: /Mercado: R\$ 300,00/ },
    { f: 'gastos com alimentação', espera: /Alimentação: R\$ 340,00/ }, { f: 'quanto foi de gasolina esse mês', espera: /Combustível: R\$ 150,00/ },
    { f: 'quanto gastei com transporte', espera: /Transporte: R\$ 175,00/ }, { f: 'quanto gastei com uber', espera: /R\$ 25,00/ },
    { f: 'quanto gastei de luz', espera: /R\$ 180,00/ }, { f: 'quanto gastei com comida', espera: /Alimentação: R\$ 340,00/ },
    { f: 'quanto gastei na padaria', espera: /R\$ 40,00/ }, { f: 'gastos com combustível', espera: /R\$ 150,00/ }] },

  { grupo: 'gastos de um período', espera: /R\$/, frases: [
    { f: 'quanto gastei ontem', espera: /ontem.*R\$ 25,00/ }, { f: 'gastos de hoje', espera: /hoje.*R\$ 40,00/ },
    { f: 'quanto gastei hoje', espera: /hoje.*R\$ 40,00/ }, { f: 'quanto gastei essa semana', espera: /semana.*R\$ 65,00/ },
    { f: 'quanto gastei mês passado', espera: /novembro.*R\$ 250,00/ }, { f: 'quanto gastei em novembro', espera: /novembro.*R\$ 250,00/ },
    { f: 'gastos de novembro', espera: /novembro.*R\$ 250,00/ }, { f: 'quanto gastei com mercado em novembro', espera: /novembro.*Mercado: R\$ 250,00/ }] },

  { grupo: 'recebimentos', espera: /R\$ 3\.000,00/, frases: [
    'quanto recebi esse mês', 'quanto entrou esse mês', 'minhas receitas', 'quanto ganhei esse mês', 'receitas do mês',
    'quanto eu recebi', 'entradas do mês', { f: 'quanto entrou em novembro', espera: /novembro.*R\$ 3\.000,00/ }] },

  { grupo: 'resumo', espera: /Entrou no mês: R\$ 3\.000,00/, frases: [
    'resumo', 'resumo financeiro', 'como estão minhas finanças', 'como tô de dinheiro', 'balanço do mês', 'como estou esse mês',
    'me dá um resumo', 'situação financeira', 'resumo do mês', 'como tá minha vida financeira'] },

  { grupo: 'minhas dívidas', espera: /Cartão C6|fatura/i, frases: [
    'o que eu devo', 'minhas dívidas', 'quanto eu devo', 'tenho dívidas?', 'mostrar dívidas', 'quanto estou devendo', 'minhas contas a pagar'] },

  { grupo: 'metas', espera: /Reserva de emergência/, frases: [
    'minhas metas', 'como estão minhas metas', 'metas', 'quanto falta pra minha meta', 'quanto falta pra reserva de emergência',
    { f: 'quanto já guardei pra viagem', espera: /Viagem.*R\$ 1\.000,00/ }, { f: 'meta da viagem', espera: /Viagem/ },
    { f: 'quanto falta pra viagem', espera: /Viagem.*R\$ 4\.000,00/ }] },

  { grupo: 'orçamento', espera: /orçamento/i, frases: [
    'meu orçamento', 'como tá meu orçamento', 'quanto ainda posso gastar', 'quanto posso gastar esse mês', 'orçamento de alimentação',
    'estourei o orçamento?', 'orçamento do mês'] },

  { grupo: 'investimentos', espera: /R\$ 5\.200,00/, frases: [
    'quanto tenho investido', 'meus investimentos', 'investimentos', 'quanto rendeu meus investimentos', 'quanto tenho aplicado',
    { f: 'qual meu patrimônio', espera: /patrimônio/i }, { f: 'patrimônio', espera: /patrimônio/i }] },

  { grupo: 'desfazer', espera: /desfazer|Desfeito|Não tenho nada/i, frases: [
    'desfazer', 'desfaz', 'apaga o último', 'errei', 'cancela o último lançamento', 'apaga o que eu lancei', 'desfaz o último'] },

  // Segunda leva (escrita sem olhar o código): erro de digitação, gíria,
  // ordem trocada, "por favor", pergunta curta.
  { grupo: 'variações: lançar', tipo: 'saida', espera: LANCAR, nao: /Receita/, frases: [
    v('Gastei 45,90 no mercado hj', '45,90'), v('gstei 30 no uber', '30,00'), v('paguei 15 reais de estacionamento', '15,00'),
    v('acabei de gastar 60 na farmácia', '60,00'), v('hoje gastei 25 com lanche', '25,00'), v('ontem paguei 90 de internet', '90,00'),
    v('lança 40 de gasolina', '40,00'), v('anota ai 40 de gasolina', '40,00'), v('registra um gasto de 70 no mercado', '70,00'),
    v('coloca 35 de pizza ai', '35,00'), v('gasto 18 padaria', '18,00'), v('R$ 22,50 lanche', '22,50'), v('150 reais mercado', '150,00'),
    v('gastei 1200 no aluguel esse mês', '1.200,00'), v('paguei a academia 89,90', '89,90'), v('mercado deu 230', '230,00'),
    v('deu 80 o uber', '80,00'), v('gastei 12 no café da manhã', '12,00'), v('paguei o dentista 300 reais', '300,00'),
    v('comprei remédio 45 reais', '45,00'), v('gastei uns 50 de gasolina', '50,00'), v('gastei mais ou menos 100 no mercado', '100,00'),
    v('gastei 50 por favor lança', '50,00'), v('por favor lança 50 de gasolina', '50,00'), v('gastei 3,50 de pão', '3,50'),
    v('gastei 50 no débito do nubank', '50,00'), v('paguei 20 em dinheiro na feira', '20,00'), v('passei 120 no cartão no mercado', '120,00')] },

  { grupo: 'variações: receber', tipo: 'entrada', espera: LANCAR, nao: /Despesa/, frases: [
    v('recebi 2.500 de salario', '2.500,00'), v('caiu meu salario de 3200', '3.200,00'), v('recebi um pix de 150', '150,00'),
    v('entrou um pix de 75', '75,00'), v('lança uma receita de 400', '400,00'), v('ganhei 30 de troco', '30,00'),
    v('recebi 120 de uma venda', '120,00'), v('vendi 5 bolos por 100', '100,00'), v('me pagaram 250', '250,00'), v('recebi o vale de 600', '600,00')] },

  { grupo: 'variações: transferir', espera: /^Transferir/, frases: [
    v('Transferi R$ 150 do Nubank para o Inter', '150,00'), v('fiz uma transferência de 90 do inter pro nubank', '90,00'),
    v('passei 300 pra carteira', '300,00'), v('saquei 200 do nubank', '200,00'), v('tirei 60 no caixa', '60,00'),
    v('mandei 500 do nubank pro inter', '500,00'), v('guardei 100 da carteira no inter', '100,00')] },

  { grupo: 'variações: saldo', espera: /^Saldo de hoje:/, frases: [
    'saldo?', 'Saldo', 'SALDO', 'qual o meu saldo?', 'quanto eu tenho hoje', 'quanto tenho agora', 'me mostra o saldo',
    'saldo por favor', 'oi qual meu saldo', 'quero ver meu saldo', 'saldo geral', 'qual é o saldo', 'meu saldo atual?', 'qnto tenho',
    'quanto dinheiro tenho', 'tô com quanto?', 'to com quanto na conta'] },

  { grupo: 'variações: fatura', espera: /^Fatura/, frases: [
    'fatura?', 'fatura c6', 'qual o valor da fatura do c6', 'me mostra a fatura', 'fatura do mês', 'quanto tá meu cartão de crédito',
    'quanto ta o cartao', 'quanto devo no c6', 'valor do cartão', 'quanto vem a fatura', 'qual o total da fatura'] },

  { grupo: 'variações: clientes', espera: /Cliente Exemplo|em atraso/, frases: [
    'quem me deve?', 'quem ta me devendo?', 'quem não me pagou ainda', 'tem cliente atrasado?', 'me mostra quem deve',
    'quanto o cliente exemplo me deve?', 'cliente exemplo me deve?', 'o cliente exemplo ta devendo?', 'quanto falta o cliente exemplo me pagar',
    'qual o saldo do cliente exemplo', 'cliente exemplo tem parcela atrasada?', 'próxima parcela do cliente exemplo', 'parcelas do cliente exemplo'] },

  { grupo: 'variações: gastos', espera: /R\$/, nao: /^Lançar|^Qual foi o valor/, frases: [
    'quanto eu gastei esse mes?', 'qnt gastei esse mês', 'quanto já gastei esse mes', 'meus gastos de dezembro', 'gastos?',
    'quanto gastei no mercado', 'quanto gastei de gasolina', 'quanto gastei com transporte esse mês', 'quanto gastei semana passada',
    'quanto gastei no mês passado', 'gastos de ontem', 'gastei quanto hoje?', 'quanto gastei com uber esse mês', 'qual foi meu maior gasto',
    'quanto gastei de luz em dezembro', 'quanto gastei esse ano', 'despesas de novembro', 'quanto saiu da conta esse mês'] },

  { grupo: 'variações: metas, orçamento, investimentos', espera: /R\$/, frases: [
    'metas?', 'como tão minhas metas', 'quanto falta pra bater a meta da viagem', 'quanto já juntei pra reserva', 'minhas metas financeiras',
    'quanto posso gastar ainda?', 'orçamento?', 'quanto sobra do orçamento', 'já estourei o orçamento de alimentação?',
    'investimentos?', 'quanto tenho no tesouro', 'meu patrimônio', 'quanto rendeu', 'quanto eu tenho aplicado'] },

  { grupo: 'variações: como fazer', espera: /›|\+|^Em [A-Z]/, frases: [
    'como faço pra cadastrar um cartão?', 'onde cadastro meu cartão de crédito', 'como adicionar conta nova', 'como crio uma conta do banco',
    'como eu coloco um cliente', 'onde ficam os clientes', 'como faço um backup dos meus dados', 'onde fica o backup',
    'como protejo meus dados com senha', 'como importar extrato', 'como trazer o extrato do banco', 'como excluir um gasto',
    'como apagar uma despesa errada', 'como trocar a categoria de um lançamento', 'como faço relatório em pdf', 'onde vejo minha fatura',
    'como cadastrar meta', 'como definir orçamento', 'como cadastrar investimento', 'como faço uma transferência entre contas',
    'como lançar uma despesa', 'como lançar uma receita', 'como registrar que o cliente pagou', 'como instalar o finanz no celular'] },

  { grupo: 'não é lançamento', espera: /./, nao: /^Lançar assim|^Qual foi o valor|^Foi um gasto/, frases: [
    'como lanço um gasto?', 'quanto gastei', 'quanto gastei com gasolina?', 'quanto recebi', 'onde vejo meus gastos', 'gastos do mês',
    'como faço para registrar uma receita', 'quanto vou receber', 'quem me pagou esse mês', 'minhas despesas', 'meu maior gasto'] },

  { grupo: 'maior gasto', espera: /^Seu maior gasto em dezembro: R\$ 300,00 · Supermercado Exemplo/, frases: [
    'qual foi meu maior gasto', 'meu maior gasto', 'maior gasto do mês', 'qual a maior despesa', 'qual meu gasto mais caro',
    'qual foi a compra mais cara', 'meus maiores gastos', { f: 'maior gasto de novembro', espera: /novembro: R\$ 250,00/ }] },

  // "Onde mais ganhei dinheiro?" (frase do chat, 28/12/2026): as entradas do mês, com o número.
  { grupo: 'onde mais ganhei', espera: /entraram R\$/, frases: ['Onde mais ganhei dinheiro?', 'onde eu mais recebi', 'onde mais ganhei este mês'] },

  { grupo: 'pagamentos recebidos', espera: /Nenhum pagamento de cliente registrado em dezembro|^Pagamentos de clientes/, frases: [
    'quem me pagou esse mês', 'quem pagou', 'quem já me pagou', 'pagamentos recebidos', 'quanto os clientes me pagaram',
    'clientes que pagaram', 'quais clientes pagaram esse mês'] },

  { grupo: 'compras no cartão', espera: /Compras no cartão nesse período: R\$ 80,00/, frases: [
    'quanto gastei semana passada', 'quanto gastei esse mês', 'gastos de dezembro'] },

  { grupo: 'resposta solta sem pergunta', espera: /^Não tenho nada esperando resposta/, frases: ['sim', 'não', 'ok', 's', 'n', 'pode', 'isso', 'cancela'] },

  { grupo: 'uber (empreendedor)', espera: /^No Uber em dezembro: lucro de R\$ 150,00/, frases: [
    'quanto lucrei no uber', 'quanto lucrei no uber esse mês', 'lucro do uber', 'quanto fiz no uber esse mês', 'quanto faturei no uber',
    'como foi o uber esse mês', 'quantas corridas eu fiz', 'resultado do uber',
    { f: 'quanto lucrei no uber ontem', espera: /^No Uber ontem: lucro de R\$ 90,00/ },
    { f: 'quanto fiz no uber hoje', espera: /^No Uber hoje: lucro de R\$ 90,00/ },
    { f: 'quantos km rodei esse mês', espera: /Rodou 120 km/ },
    { f: 'quanto gastei com uber', espera: /^Em dezembro, com Aplicativo: R\$ 25,00/ }] },

  { grupo: 'doces (empreendedor)', espera: /Venda de Doces/, frases: [
    'quanto lucrei com os doces', 'quanto vendi de doces esse mês', 'resultado dos doces', 'quanto os revendedores me devem'] },

  { grupo: 'como usar o app', espera: /›/, frases: [
    { f: 'como cadastro um cartão', espera: /Cartão de crédito/ }, { f: 'como adiciono uma conta', espera: /Conta/ },
    { f: 'como cadastro um cliente', espera: /Clientes/ }, { f: 'onde vejo meus clientes', espera: /Clientes/ },
    { f: 'como faço backup', espera: /Backup/ }, { f: 'como coloco senha nos dados', espera: /Senha dos dados/ },
    { f: 'como mudo o tema', espera: /tema|Aparência/i }, { f: 'como crio uma meta', espera: /Meta/i },
    { f: 'como faço um orçamento', espera: /Orçamento/i }, { f: 'como importo o extrato', espera: /extrato/i },
    { f: 'como apago um lançamento', espera: /Apagar|Excluir/i }, { f: 'como registro um pagamento de cliente', espera: /Registrar pagamento/ },
    { f: 'como gero o pdf do mês', espera: /PDF|Relatório/i }, { f: 'onde vejo a fatura', espera: /fatura/i },
    { f: 'como mudo a categoria de um gasto', espera: /categoria/i }, { f: 'como instalo o app no celular', espera: /tela inicial|Baixar/i },
    { f: 'como cadastro um investimento', espera: /Investir/ }, { f: 'onde fica o uber', espera: /Empreendedor › Uber/ },
    { f: 'onde vejo os doces', espera: /Empreendedor › Doces/ }, { f: 'como lanço uma transferência', espera: /Transferência/ },
    { f: 'como lanço um gasto', espera: /gastei|Despesa/i }, { f: 'como eu uso o chat', espera: /gastei/i }] }
];

export const totalDeFrases = grupos.reduce((s, g) => s + g.frases.length, 0);
