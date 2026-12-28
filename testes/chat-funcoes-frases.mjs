// As frases de pedido de cada função do app (pedido de 28/12/2026): "as
// frases de pedido de cada função devem ter 50 tipos de variações
// possíveis, jeitos de solicitar diferentes" — e "tem que ser frases
// possíveis, não apenas aleatórias".
//
// Por isso nada aqui junta qualquer verbo com qualquer coisa. Cada função
// tem grupos em que todo verbo combina com todo objeto do grupo ("paga só
// uma parte da fatura", nunca "registra uma parte da fatura"), e os
// modelos são jeitos de pedir que as pessoas usam no chat: "pode…?",
// "tem como…?", "me leva para…", "quero…", "Finanz, …", com e sem "por
// favor", com pressa, sem acento. Telas têm os modelos de tela ("abre",
// "me leva para", "entra em"), períodos os de período ("muda para o mês
// passado") e cada função ainda tem as frases escritas à mão, do jeito
// que alguém escreveria. O teste t245 manda todas para o chat e confere a
// função que cada uma chama. Só nomes fictícios, os dos dados de
// testes/chat-simulacao.mjs (Maria Exemplo, Cliente Exemplo, Nubank…).

export const MINIMO = 50;
const ALVO = 56;

// "o simulador" → do simulador / no simulador / para o simulador / pro simulador
function formas(np) {
  const m = /^(o|a|os|as) (.+)$/i.exec(np);
  if (!m) return { o: np, de: 'de ' + np, em: 'em ' + np, para: 'para ' + np, pra: 'pra ' + np, fica: 'fica' };
  const art = m[1].toLowerCase();
  return { o: np, de: 'd' + np, em: 'n' + np, para: 'para ' + np, pra: 'pr' + np, fica: art.length === 2 ? 'ficam' : 'fica' };
}

// Telas: só verbo forte (abrir, levar, ir, entrar, acessar). "Mostra" e
// "ver" ficam de fora: pergunta de número recebe o número, não a tela.
const TELA = [
  'abre {o}', 'abrir {o}', 'abra {o}', 'me abre {o}', 'abre {o} pra mim', 'abre {o} por favor', 'por favor, abre {o}',
  'pode abrir {o}?', 'pode abrir {o} pra mim?', 'consegue abrir {o}?', 'tem como abrir {o}?', 'da pra abrir {o}?', 'dá pra abrir {o} agora?',
  'quero abrir {o}', 'queria abrir {o}', 'preciso abrir {o}', 'gostaria de abrir {o}', 'bora abrir {o}',
  'abre ai {o}', 'abre {o} agora', 'abre {o} pfv', 'abrir {o} pf', 'Finanz, abre {o}', 'oi, abre {o}', 'abre {o} rapidinho',
  'voce pode abrir {o}?', 'vc abre {o}?', 'abre pra mim {o}', 'abre logo {o}', '!abre {o}',
  'me leva {para}', 'me leva {pra}', 'me leva {para} por favor', 'me leva ate {o}', 'pode me levar {para}?', 'quero ir {para}', 'queria ir {para}',
  'ir {para}', 'vai {para}', 'vai {pra}', 'vamos {para}', 'bora {pra}',
  'entra {em}', 'quero entrar {em}', 'acessa {o}', 'acessar {o}', 'quero acessar {o}', 'acessa {o} pra mim',
  'abre a tela {de}', 'me mostra a tela {de}', 'quero a tela {de}', 'vai na tela {de}', 'abre a página {de}'
];
const COMO_TELA = ['como faço para abrir {o}?', 'onde {fica} {o}?', 'onde acho {o}?', 'como acesso {o}?', 'como chego {em}?', 'por onde eu entro {em}?'];

// Período e mês: mudar o que as telas mostram.
const PERIODO = [
  'muda {para}', 'mudar {para}', 'muda o período {para}', 'muda a tela {para}', 'troca {para}', 'trocar {para}', 'troca o período {para}',
  'passa {para}', 'passar {para}', 'passa a tela {para}', 'coloca {em}', 'colocar {em}', 'coloca o período {em}', 'põe {em}', 'deixa {em}',
  'deixa a tela {em}', 'filtra {o}', 'filtrar {o}', 'quero filtrar {o}', 'vai {para}', 'ir {para}', 'quero ir {para}', 'me leva {para}',
  'me leva {pra}', 'vamos {para}', 'abre {o}', 'abrir {o}', 'abre {o} pra mim', 'pode abrir {o}?', 'quero abrir {o}',
  'pode mudar {para}?', 'consegue mudar {para}?', 'tem como mudar {para}?', 'da pra trocar {para}?', 'quero mudar {para}',
  'queria mudar {para}', 'preciso mudar {para}', 'quero trocar {para}', 'quero passar {para}', 'muda {para} por favor', 'troca {para} pfv',
  'Finanz, muda {para}', '!muda {para}', 'me leva {para} por favor', 'vai {para} agora', 'muda pra mim {para}', 'coloca a tela {em}',
  'muda logo {para}', 'troca ai {para}', 'passa ai {para}', 'filtra {o} pra mim', 'pode filtrar {o}?', 'quero colocar {em}'
];
const COMO_PERIODO = ['como faço para ver {o}?', 'como mudo {para}?', 'como coloco {em}?', 'onde eu mudo {para}?'];

// Pedido: {V} o verbo como se fala ("manda"), {Vn} o infinitivo ("mandar").
// "U:" é a pessoa que faz ("quero lançar…"); "B:" pede para o app fazer
// ("pode mostrar…?"). Um grupo 'app' (mostrar, dizer, ler: só o app faz)
// pula os U ("quero mostrar o que você não entendeu" ninguém escreve); um
// grupo 'eu' (sair: só a pessoa faz) pula os B ("pode sair da conta pra
// mim?" também não).
const PEDIDO = [
  '{V} {o}', '{Vn} {o}', 'B:{V} {o} pra mim', '{V} {o} por favor', 'por favor, {V} {o}', '{V} {o} pfv', '{Vn} {o} pf',
  'B:pode {Vn} {o}?', 'B:pode {Vn} {o} pra mim?', 'B:consegue {Vn} {o}?', 'B:consegue {Vn} {o} pra mim?', 'tem como {Vn} {o}?', 'da pra {Vn} {o}?',
  'dá pra {Vn} {o} agora?', 'tem jeito de {Vn} {o}?', 'é possível {Vn} {o}?',
  'U:quero {Vn} {o}', 'U:eu quero {Vn} {o}', 'U:quero {Vn} {o} agora', 'U:quero só {Vn} {o}', 'U:queria {Vn} {o}', 'U:queria {Vn} {o} agora',
  'U:gostaria de {Vn} {o}', 'U:preciso {Vn} {o}', 'U:eu preciso {Vn} {o}', 'U:preciso muito {Vn} {o}', 'U:tenho que {Vn} {o}',
  'U:vou {Vn} {o}', 'U:bora {Vn} {o}', 'U:vamos {Vn} {o}', 'U:me ajuda a {Vn} {o}', 'U:deixa eu {Vn} {o}',
  '{V} ai {o}', '{V} {o} agora', '{V} {o} rapidinho', '{V} logo {o}', 'B:{V} pra mim {o}', 'agora {V} {o}', 'só {V} {o}',
  'Finanz, {V} {o}', 'U:Finanz, quero {Vn} {o}', 'oi, {V} {o}', 'B:oi Finanz, pode {Vn} {o}?', 'bom dia! {V} {o}', 'U:boa tarde, queria {Vn} {o}',
  'B:voce pode {Vn} {o}?', 'B:vc consegue {Vn} {o}?', '{V} {o}, valeu', 'B:{V} {o} pra mim, obrigado', 'B:me faz um favor, {V} {o}', '!{V} {o}'
];
const COMO_PEDIDO = ['como faço para {Vn} {o}?', 'como faço pra {Vn} {o}?', 'como eu faço pra {Vn} {o}?', 'onde eu consigo {Vn} {o}?',
  'como {Vn} {o}?', 'onde dá pra {Vn} {o}?'];

// Verbos de sempre.
const V = {
  lancar: [['lança', 'lançar'], ['registra', 'registrar'], ['anota', 'anotar'], ['adiciona', 'adicionar'], ['coloca', 'colocar'], ['inclui', 'incluir']],
  cadastrar: [['cadastra', 'cadastrar'], ['adiciona', 'adicionar'], ['cria', 'criar'], ['inclui', 'incluir']],
  editar: [['edita', 'editar'], ['altera', 'alterar'], ['muda', 'mudar'], ['corrige', 'corrigir'], ['atualiza', 'atualizar']],
  apagar: [['exclui', 'excluir'], ['apaga', 'apagar'], ['deleta', 'deletar'], ['remove', 'remover'], ['tira', 'tirar']]
};

function semAcento(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
export function chaveDaFrase(f) { return semAcento(String(f).toLowerCase()).replace(/[?!.,:;]/g, ' ').replace(/\s+/g, ' ').trim(); }

function preencher(modelo, m) {
  const caixaAlta = modelo.charAt(0) === '!';
  let s = (caixaAlta ? modelo.slice(1) : modelo).replace(/\{(\w+)\}/g, (_, k) => {
    if (m[k] === undefined) throw new Error('falta ' + k + ' em "' + modelo + '"');
    return m[k];
  });
  s = s.replace(/\s+/g, ' ').replace(/\s+([?!,])/g, '$1').trim();
  return caixaAlta ? s.toUpperCase() : s;
}

// Objeto que já é "a tela…", "a aba…" não ganha "abre a tela da tela…".
const JA_E_TELA = /^(a|o) (tela|página|pagina|aba)\b/i;

function fontesDe(spec) {
  const fontes = [];
  if (spec.tela) {
    fontes.push({ modelos: TELA.concat(spec.semComo ? [] : COMO_TELA), objs: spec.tela.map(formas) });
  }
  if (spec.periodo) {
    fontes.push({ modelos: PERIODO.concat(spec.semComo ? [] : COMO_PERIODO), objs: spec.periodo.map(formas) });
  }
  (spec.pedido || []).forEach((g) => {
    const modelos = PEDIDO.filter((m) => !(g.quem === 'app' && m.startsWith('U:')) && !(g.quem === 'eu' && m.startsWith('B:')))
      .map((m) => m.replace(/^[UB]:/, ''));
    fontes.push({ modelos: modelos.concat(spec.semComo || g.semComo || g.quem === 'app' ? [] : COMO_PEDIDO), objs: g.o.map((o) => ({ o })), verbos: g.v });
  });
  return fontes;
}

// Gira os modelos de cada fonte com os objetos e os verbos dela, uma fonte
// de cada vez, até ter as frases da função.
function gerar(spec) {
  const saida = [];
  const vistos = new Set();
  const por = (f) => { const k = chaveDaFrase(f); if (f && !vistos.has(k)) { vistos.add(k); saida.push(f); return true; } return false; };
  (spec.frases || []).forEach(por);
  const alvo = Math.max(spec.alvo || ALVO, saida.length);
  const fontes = fontesDe(spec);
  const iteradores = fontes.map((fonte) => (function* () {
    const nV = fonte.verbos ? fonte.verbos.length : 1;
    const voltas = Math.max(fonte.objs.length * nV, 1);
    for (let volta = 0; volta < voltas; volta++) {
      for (let i = 0; i < fonte.modelos.length; i++) {
        const modelo = fonte.modelos[i];
        const obj = fonte.objs[(i + volta) % fonte.objs.length];
        if (JA_E_TELA.test(obj.o) && /\{de\}/.test(modelo)) continue;
        const m = Object.assign({}, obj);
        m.O = String(obj.o).toUpperCase();
        if (fonte.verbos) { const par = fonte.verbos[(i * 3 + volta) % nV]; m.V = par[0]; m.Vn = par[1]; }
        yield preencher(modelo, m);
      }
    }
  })());
  let vivos = iteradores.length;
  const acabou = iteradores.map(() => false);
  while (saida.length < alvo && vivos > 0) {
    iteradores.forEach((it, k) => {
      if (acabou[k] || saida.length >= alvo) return;
      for (;;) {
        const r = it.next();
        if (r.done) { acabou[k] = true; vivos--; return; }
        if (por(r.value)) return;
      }
    });
  }
  return saida;
}

export const FRASES = {
  // ---------- Botão + ----------
  'lancar-despesa': {
    pedido: [{ v: V.lancar, o: ['uma despesa', 'um gasto', 'uma despesa nova', 'um gasto novo', 'uma saída', 'mais um gasto', 'outro gasto'] }],
    frases: ['gastei 50 no mercado', 'paguei 30 de uber', 'comprei pão por 12 reais', 'gastei 80 de gasolina ontem', 'despesa de 45 na farmácia',
      'gastei 100 no bar', 'gastei 25 no ifood', 'comprei um tênis de 300', 'paguei 60 de internet', 'gastei 15 reais de lanche', 'nova despesa',
      'novo gasto', 'despesa nova', 'abre o formulário de despesa', 'quero lançar uma despesa de 40 reais']
  },
  'lancar-receita': {
    pedido: [{ v: V.lancar, o: ['uma receita', 'um recebimento', 'uma entrada', 'um ganho', 'uma receita nova', 'mais uma entrada', 'outra receita'] }],
    frases: ['recebi 200 no pix', 'ganhei 150 de freela', 'entrou 3000 de salário', 'recebi 80 de um bico', 'caiu 500 na conta', 'recebi 1200 do aluguel',
      'ganhei 50 de presente', 'recebi meu salário de 2500', 'nova receita', 'receita nova', 'abre o formulário de receita']
  },
  'lancar-cartao': {
    pedido: [{ v: [['lança', 'lançar'], ['registra', 'registrar'], ['anota', 'anotar'], ['adiciona', 'adicionar'], ['coloca', 'colocar']],
      o: ['uma compra no cartão', 'um gasto no cartão', 'uma despesa no cartão', 'uma compra no cartão de crédito', 'um gasto no cartão C6'] }],
    frases: ['comprei 80 no cartão c6', 'gastei 120 no cartão', 'passei 200 no cartão c6', 'compra de 60 no cartão de crédito',
      'gastei 45 no cartão de crédito', 'paguei 90 no cartão c6', 'nova compra no cartão', 'abre o formulário de gasto no cartão']
  },
  'transferir': {
    pedido: [
      { v: [['faz', 'fazer'], ['lança', 'lançar'], ['registra', 'registrar'], ['anota', 'anotar']],
        o: ['uma transferência', 'uma transferência entre contas', 'uma transferência do Nubank pro Inter', 'uma transferência da Carteira pro Nubank'] },
      { v: [['transfere', 'transferir'], ['passa', 'passar']], o: ['100 do Nubank pro Inter', '50 da Carteira para o Nubank', 'dinheiro do Nubank pra Carteira', '200 do Inter pro Nubank'] }
    ],
    frases: ['transferi 200 do nubank pra carteira', 'saquei 100', 'depositei 50 no inter', 'passei 300 do inter pro nubank', 'nova transferência',
      'transferência entre contas', 'transferi 30 da carteira pro nubank']
  },
  'lancar-parcelado': {
    pedido: [
      { v: [['lança', 'lançar'], ['registra', 'registrar'], ['anota', 'anotar'], ['cadastra', 'cadastrar']],
        o: ['uma compra parcelada', 'um gasto parcelado', 'uma despesa parcelada', 'uma compra em 10x', 'uma compra em 6 vezes'] },
      { v: [['parcela', 'parcelar']], o: ['uma compra', 'uma compra em 10x', 'um gasto em 5 vezes'] }
    ],
    frases: ['compra parcelada', 'nova compra parcelada', 'comprei uma geladeira em 10x', 'comprei um celular em 12 vezes']
  },
  'lancar-fixo': {
    pedido: [{ v: [['lança', 'lançar'], ['cadastra', 'cadastrar'], ['registra', 'registrar'], ['adiciona', 'adicionar'], ['cria', 'criar']],
      o: ['uma conta fixa', 'uma despesa fixa mensal', 'um gasto fixo mensal', 'uma mensalidade', 'uma conta de todo mês'] }],
    frases: ['lançar um gasto que se repete todo mês', 'registrar uma despesa de todo mês', 'cadastrar uma conta que vem todos os meses',
      'nova conta fixa', 'tenho uma mensalidade nova pra lançar']
  },
  'editar-lancamento': {
    pedido: [{ v: V.editar.concat([['arruma', 'arrumar']]), o: ['o gasto da Padaria Exemplo', 'o lançamento do Posto Exemplo', 'a despesa do Supermercado Exemplo',
      'a receita do Salário', 'o último lançamento', 'um lançamento', 'o valor do gasto da Padaria Exemplo', 'a data do lançamento do Posto Exemplo'] }]
  },
  'excluir-lancamento': {
    pedido: [{ v: V.apagar, o: ['o gasto da Padaria Exemplo', 'o lançamento do Posto Exemplo', 'a despesa do Supermercado Exemplo', 'a receita do Salário',
      'o último lançamento', 'um lançamento', 'esse gasto da Padaria Exemplo'] }]
  },
  'mudar-categoria': {
    pedido: [{ v: [['muda', 'mudar'], ['troca', 'trocar'], ['altera', 'alterar'], ['corrige', 'corrigir']],
      o: ['a categoria do gasto da Padaria Exemplo', 'a categoria do lançamento do Posto Exemplo', 'a categoria da despesa do Supermercado Exemplo',
        'a categoria da receita do Salário', 'a categoria desse lançamento', 'a categoria do último gasto'] }],
    frases: ['o gasto da Padaria Exemplo está na categoria errada', 'a categoria do Posto Exemplo está errada']
  },

  // ---------- Transações ----------
  'transacoes': { tela: ['as transações', 'os lançamentos', 'as movimentações', 'a lista de lançamentos', 'as minhas transações', 'o histórico de transações'] },
  'transacoes-receitas': {
    tela: ['as receitas', 'as entradas', 'a lista de receitas', 'as minhas receitas'],
    pedido: [{ v: [['filtra', 'filtrar']], o: ['só as receitas', 'as receitas nas transações', 'as entradas'] }]
  },
  'transacoes-despesas': {
    tela: ['as despesas', 'as saídas', 'a lista de despesas', 'as minhas despesas', 'os gastos', 'a lista de gastos'],
    pedido: [{ v: [['filtra', 'filtrar']], o: ['só as despesas', 'os gastos nas transações', 'as saídas'] }]
  },
  'transacoes-transferencias': {
    tela: ['as transferências', 'a lista de transferências', 'as minhas transferências'],
    pedido: [{ v: [['filtra', 'filtrar']], o: ['só as transferências', 'as transferências nas transações'] }]
  },
  'buscar-lancamento': {
    pedido: [{ v: [['procura', 'procurar'], ['busca', 'buscar'], ['pesquisa', 'pesquisar'], ['acha', 'achar'], ['encontra', 'encontrar']],
      o: ['o gasto da Padaria Exemplo', 'o lançamento do Posto Exemplo', 'a despesa de luz', 'o Supermercado Exemplo nas transações', 'o gasto do Restaurante Exemplo'] }]
  },
  'ver-categoria': { tela: ['os gastos com Alimentação', 'os gastos de Transporte', 'as despesas com Moradia', 'a categoria Alimentação', 'os lançamentos da categoria Transporte'] },
  'achar-transferencias': {
    pedido: [{ v: [['acha', 'achar'], ['junta', 'juntar'], ['encontra', 'encontrar'], ['procura', 'procurar']],
      o: ['as transferências entre as minhas contas', 'as transferências entre contas', 'as transferências que estão separadas', 'as transferências entre o Nubank e o Inter'] }]
  },

  // ---------- Período e mês ----------
  'transacoes-periodo': { tela: ['as transações de novembro', 'os lançamentos de outubro', 'as despesas da semana passada', 'os gastos de ontem',
    'as receitas de dezembro', 'as transações dos últimos 3 meses', 'os lançamentos do último ano', 'as transferências de novembro', 'as transações desta semana'] },
  'periodo-mes-atual': {
    periodo: ['o mês atual', 'o mês de hoje', 'o mês corrente'],
    frases: ['volta pro mês atual', 'voltar para este mês', 'volta pro mês de hoje', 'voltar ao mês atual', 'quero voltar pro mês atual',
      'volta para o mês atual por favor', 'volta pra este mês', 'me leva de volta pro mês atual']
  },
  'periodo-3-meses': { periodo: ['os últimos 3 meses', 'os últimos três meses', 'o trimestre', 'os 3 últimos meses'] },
  'periodo-ano': { periodo: ['o último ano', 'os últimos 12 meses', 'os últimos doze meses', 'o ano todo', 'o ano inteiro'] },
  'periodo-escolher': {
    pedido: [{ v: [['escolhe', 'escolher'], ['define', 'definir'], ['seleciona', 'selecionar']],
      o: ['as datas', 'as datas do período', 'outro período', 'um período personalizado'] },
      { v: [['muda', 'mudar'], ['troca', 'trocar']], o: ['o período', 'as datas', 'as datas do período', 'o período das telas'] }],
    frases: ['período personalizado', 'filtrar por período', 'quero filtrar o período']
  },
  'mes-anterior': {
    periodo: ['o mês passado', 'o mês anterior'],
    frases: ['volta um mês', 'voltar um mês', 'volta para o mês passado', 'volta pro mês anterior', 'quero voltar um mês', 'volta um mês por favor']
  },
  'proximo-mes': {
    periodo: ['o próximo mês', 'o mês que vem', 'o mês seguinte'],
    frases: ['avança um mês', 'avançar um mês', 'pula para o mês seguinte', 'pula pro próximo mês', 'quero avançar um mês', 'avança pro mês que vem']
  },
  'ver-mes': { periodo: ['novembro', 'outubro', 'setembro', 'agosto', 'o mês de novembro', 'dezembro de 2026'] },

  // ---------- Contas ----------
  'nova-conta': {
    pedido: [{ v: V.cadastrar, o: ['uma conta', 'uma conta de banco', 'uma conta bancária', 'uma conta nova', 'um banco novo', 'uma conta poupança',
      'mais uma conta', 'a conta do Banco do Brasil'] }],
    frases: ['nova conta', 'nova conta de banco', 'conta nova', 'quero colocar meu banco no app', 'adicionar o Itaú como conta']
  },
  'extrato-conta': { tela: ['o extrato do Nubank', 'o extrato da Carteira', 'o extrato do Inter', 'a conta Nubank', 'a conta do Inter', 'o extrato da conta'] },
  'editar-conta': { pedido: [{ v: V.editar, o: ['a conta Nubank', 'a conta do Inter', 'a conta Carteira', 'os dados da conta Nubank', 'o nome da conta Inter', 'uma conta'] }] },
  'excluir-conta': { pedido: [{ v: V.apagar, o: ['a conta Nubank', 'a conta do Inter', 'a conta Carteira', 'essa conta do Inter', 'uma conta'] }] },
  'conferir-conta': {
    pedido: [
      { v: [['confere', 'conferir'], ['confira', 'conferir']], o: ['a conta Nubank', 'o saldo do Inter com o banco', 'a Carteira', 'o Nubank com o extrato do banco', 'o saldo da conta Nubank'] },
      { v: [['compara', 'comparar']], o: ['o saldo do Nubank com o banco', 'o saldo do Inter com o extrato do banco'] }
    ],
    frases: ['o saldo do Nubank está errado', 'o saldo do inter não bate com o banco', 'o saldo da carteira está diferente do banco',
      'meu saldo do nubank tá errado', 'o saldo do Inter não está batendo com o banco']
  },
  'saldo-inicial': {
    pedido: [{ v: [['acerta', 'acertar'], ['corrige', 'corrigir'], ['muda', 'mudar'], ['ajusta', 'ajustar'], ['arruma', 'arrumar'], ['coloca', 'colocar']],
      o: ['o saldo inicial do Nubank', 'o saldo inicial', 'o saldo inicial da conta Inter', 'o saldo inicial da Carteira'] }]
  },
  'tirar-repetidos': {
    pedido: [{ v: [['tira', 'tirar'], ['apaga', 'apagar'], ['remove', 'remover'], ['limpa', 'limpar'], ['exclui', 'excluir']],
      o: ['os repetidos do Nubank', 'os lançamentos duplicados', 'os lançamentos repetidos da Carteira', 'o que está duplicado no Nubank', 'os lançamentos que vieram repetidos'] }]
  },
  'apagar-conta-tudo': {
    pedido: [{ v: [['apaga', 'apagar'], ['exclui', 'excluir'], ['limpa', 'limpar'], ['remove', 'remover']],
      o: ['tudo da conta Nubank', 'todos os lançamentos do Inter', 'tudo da conta Carteira', 'todos os lançamentos da conta Nubank', 'tudo desta conta'] }]
  },
  'desfazer-importacao': {
    pedido: [{ v: [['desfaz', 'desfazer'], ['cancela', 'cancelar'], ['tira', 'tirar'], ['apaga', 'apagar'], ['remove', 'remover']],
      o: ['a importação do Nubank', 'a importação do extrato do Inter', 'a última importação', 'a importação que eu fiz', 'o extrato que eu importei'] }],
    frases: ['importei errado, quero desfazer', 'a importação deu errado', 'importei o extrato errado', 'quero desfazer a importação']
  },
  'total-em-contas': { tela: ['as minhas contas', 'as contas', 'a lista de contas', 'as contas de banco'] },

  // ---------- Cartões ----------
  'novo-cartao': {
    pedido: [{ v: V.cadastrar, o: ['um cartão', 'um cartão de crédito', 'um cartão novo', 'o meu cartão do Itaú', 'mais um cartão', 'outro cartão de crédito'] }],
    frases: ['novo cartão', 'cartão novo', 'novo cartão de crédito', 'quero colocar meu cartão no app']
  },
  'ver-fatura': { tela: ['a fatura', 'a fatura do cartão', 'a fatura do C6', 'o cartão C6', 'a fatura do Cartão C6'] },
  'editar-cartao': { pedido: [{ v: V.editar, o: ['o cartão C6', 'o cartão do C6', 'o dia de vencimento do cartão C6', 'o fechamento do cartão C6', 'um cartão'] }] },
  'excluir-cartao': { pedido: [{ v: V.apagar, o: ['o cartão C6', 'o cartão do C6', 'esse cartão C6', 'um cartão'] }] },
  'pagar-fatura': {
    pedido: [{ v: [['paga', 'pagar'], ['quita', 'quitar']], o: ['a fatura', 'a fatura do cartão', 'a fatura do C6', 'a fatura do cartão C6'] }],
    frases: ['paguei a fatura', 'paguei a fatura do C6', 'quitei a fatura', 'registrar o pagamento da fatura', 'lançar o pagamento da fatura do cartão',
      'paguei o cartão', 'paguei o cartão C6']
  },
  'pagamento-parcial': {
    pedido: [
      { v: [['paga', 'pagar'], ['quita', 'quitar']], o: ['só uma parte da fatura', 'uma parte da fatura do C6', 'metade da fatura do cartão', 'só um pedaço da fatura'] },
      { v: [['faz', 'fazer'], ['registra', 'registrar'], ['lança', 'lançar']], o: ['um pagamento parcial da fatura', 'o pagamento parcial do cartão C6', 'um pagamento parcial do cartão'] }
    ],
    frases: ['pagamento parcial da fatura', 'paguei uma parte da fatura', 'paguei só parte da fatura do C6', 'não consegui pagar tudo, paguei só uma parte da fatura']
  },
  'estorno-cartao': {
    pedido: [{ v: [['lança', 'lançar'], ['registra', 'registrar'], ['anota', 'anotar'], ['coloca', 'colocar']],
      o: ['um estorno no cartão', 'um estorno do C6', 'o reembolso no cartão', 'um crédito no cartão', 'o estorno da compra no cartão'] }],
    frases: ['estorno de 50 no cartão', 'veio um estorno no cartão c6', 'recebi um reembolso no cartão', 'a loja estornou a compra no cartão']
  },
  'composicao-fatura': {
    pedido: [{ v: [['analisa', 'analisar'], ['detalha', 'detalhar']], o: ['a fatura', 'a fatura do cartão', 'a fatura do mês', 'a fatura do C6'] },
      { v: [['explica', 'explicar']], o: ['a fatura', 'a fatura do cartão', 'a fatura do C6'], quem: 'app' }],
    frases: ['de onde veio a fatura', 'composição da fatura', 'análise da fatura', 'fatura detalhada', 'quero entender a fatura do C6', 'me explica a fatura',
      'por que a fatura veio tão alta?']
  },
  'apagar-gastos-cartao': {
    pedido: [{ v: [['apaga', 'apagar'], ['exclui', 'excluir'], ['limpa', 'limpar'], ['remove', 'remover'], ['tira', 'tirar']],
      o: ['todos os gastos do cartão', 'os gastos do cartão C6', 'os gastos do cartão', 'todos os gastos do cartão de crédito'] }]
  },

  // ---------- Importar e colar ----------
  'importar-extrato': {
    pedido: [
      { v: [['importa', 'importar'], ['sobe', 'subir'], ['carrega', 'carregar']], o: ['o extrato', 'o extrato do banco', 'um extrato em PDF', 'o extrato do Nubank', 'o arquivo do extrato', 'o PDF do extrato'] },
      { v: [['manda', 'mandar'], ['envia', 'enviar']], o: ['o extrato em PDF', 'o arquivo do extrato do banco'] }
    ],
    frases: ['importar extrato', 'quero importar o extrato do banco', 'tenho o PDF do banco, quero importar', 'importar o OFX do banco']
  },
  'colar-extrato': {
    pedido: [{ v: [['cola', 'colar'], ['cole', 'colar']], o: ['o extrato', 'o extrato do banco', 'o texto do extrato', 'o extrato do Nubank'] }],
    frases: ['colar o extrato', 'vou colar o extrato do banco', 'copiei o extrato do banco, onde colo?', 'quero colar o texto do extrato']
  },

  // ---------- Planejar ----------
  'planejar': { tela: ['o Planejar', 'o planejamento', 'o meu planejamento', 'o planejamento financeiro'],
    frases: ['planejar', 'planejamento', 'abre a aba Planejar', 'vai pra aba de planejamento'] },
  'ver-metas': { tela: ['as metas', 'as minhas metas', 'as metas financeiras', 'a lista de metas'] },
  'nova-meta': {
    pedido: [{ v: [['cria', 'criar'], ['faz', 'fazer'], ['adiciona', 'adicionar'], ['cadastra', 'cadastrar'], ['monta', 'montar']],
      o: ['uma meta', 'uma meta nova', 'um objetivo', 'uma meta financeira', 'mais uma meta', 'outra meta'] }],
    frases: ['nova meta', 'meta nova', 'nova meta viagem de 5 mil', 'criar meta carro novo 30000', 'criar uma meta de 10 mil', 'nova meta para juntar 2000',
      'quero juntar dinheiro pra uma viagem, cria uma meta']
  },
  'editar-meta': { pedido: [{ v: V.editar, o: ['a meta Viagem', 'a meta Reserva de emergência', 'o valor da meta Viagem', 'o prazo da meta Viagem', 'uma meta'] }] },
  'excluir-meta': { pedido: [{ v: V.apagar, o: ['a meta Viagem', 'a meta Reserva de emergência', 'essa meta Viagem', 'uma meta'] }] },
  'guardar-na-meta': {
    pedido: [{ v: [['guarda', 'guardar'], ['coloca', 'colocar'], ['deposita', 'depositar'], ['põe', 'pôr'], ['separa', 'separar']],
      o: ['200 na meta Viagem', 'dinheiro na meta', '100 na meta Reserva de emergência', 'um valor na meta Viagem', '50 reais pra meta Viagem'] }],
    frases: ['guardei 100 na meta Viagem', 'juntei 300 pra meta', 'depositei 50 na meta Reserva de emergência']
  },
  'definir-orcamento': {
    pedido: [{ v: [['define', 'definir'], ['coloca', 'colocar'], ['muda', 'mudar'], ['edita', 'editar'], ['ajusta', 'ajustar'], ['abre', 'abrir']],
      o: ['o orçamento', 'o orçamento do mês', 'o teto de gastos', 'o limite de gastos do mês', 'o orçamento mensal'] }],
    frases: ['orçamento de 3000 por mês', 'quero um limite de gastos de 2500', 'colocar o teto de gastos em 4000']
  },
  'reserva': {
    tela: ['a reserva de emergência'],
    pedido: [{ v: [['configura', 'configurar'], ['calcula', 'calcular'], ['define', 'definir'], ['edita', 'editar'], ['ajusta', 'ajustar']],
      o: ['a reserva de emergência', 'a minha reserva de emergência', 'o valor da reserva de emergência', 'a reserva'] }]
  },
  'aposentadoria': { tela: ['a aposentadoria', 'o plano da aposentadoria', 'a minha aposentadoria', 'o planejamento da aposentadoria'],
    frases: ['aposentadoria', 'planejar a aposentadoria', 'simular a aposentadoria', 'quero me aposentar, me ajuda a planejar'] },
  'recorrentes': {
    tela: ['as recorrentes', 'as assinaturas', 'os gastos fixos', 'as minhas assinaturas', 'as contas recorrentes'],
    pedido: [{ v: [['revisa', 'revisar'], ['confere', 'conferir']], o: ['as assinaturas', 'os gastos recorrentes', 'as minhas assinaturas'] }],
    frases: ['recorrentes', 'assinaturas', 'quero revisar as assinaturas', 'revisar os gastos que se repetem']
  },
  'onde-economizar': {
    tela: ['as dicas de economia', 'as sugestões de economia'],
    frases: ['onde economizar', 'onde posso economizar', 'me ajuda a economizar', 'quero economizar', 'preciso economizar', 'dicas para economizar',
      'onde dá pra economizar', 'como economizar mais', 'quero gastar menos', 'preciso gastar menos', 'me ajuda a gastar menos', 'onde eu consigo economizar?']
  },
  'previsto-do-mes': { tela: ['o previsto do mês', 'a previsão do mês', 'o previsto', 'a previsão de fechamento do mês'],
    frases: ['previsto do mês', 'como o mês vai fechar', 'como vai fechar o mês?', 'previsão do mês'] },
  'analise-completa': {
    tela: ['a análise completa', 'a análise do mês', 'a análise completa do mês'],
    pedido: [{ v: [['faz', 'fazer'], ['gera', 'gerar']], o: ['uma análise completa do mês', 'a análise do mês', 'uma análise completa'] }],
    frases: ['análise completa', 'análise do mês', 'quero uma análise completa do meu mês']
  },
  'avisos': { tela: ['os avisos', 'os alertas', 'os avisos do mês', 'os meus avisos', 'os alertas do mês'], frases: ['avisos', 'alertas', 'tem algum aviso pra mim?'] },
  'saude-financeira': { tela: ['a saúde financeira', 'a minha nota', 'a nota de saúde', 'a minha saúde financeira', 'a nota da saúde financeira'],
    frases: ['saúde financeira', 'minha saúde financeira', 'como é calculada a minha nota?'] },

  // ---------- Investir ----------
  'investir': { tela: ['os investimentos', 'o Investir', 'os meus investimentos', 'a carteira de investimentos', 'a parte de investimentos'],
    frases: ['aba de investimentos'] },
  'investir-alocacao': { tela: ['a alocação', 'a alocação dos investimentos', 'a alocação da carteira'], frases: ['alocação', 'alocação dos investimentos'] },
  'investir-ativos': { tela: ['os ativos', 'a lista de ativos', 'os meus ativos', 'os ativos da carteira'] },
  'investir-rentabilidade': { tela: ['a rentabilidade', 'a rentabilidade dos investimentos', 'a minha rentabilidade', 'a rentabilidade da carteira'],
    frases: ['rentabilidade', 'rentabilidade da carteira'] },
  'novo-ativo': {
    pedido: [{ v: [['cadastra', 'cadastrar'], ['adiciona', 'adicionar'], ['registra', 'registrar'], ['inclui', 'incluir']],
      o: ['um investimento', 'um ativo', 'uma aplicação', 'um CDB', 'um investimento novo', 'uma ação'] }],
    frases: ['novo investimento', 'novo ativo', 'comprei umas ações, quero cadastrar']
  },
  'editar-ativo': { pedido: [{ v: [['edita', 'editar'], ['altera', 'alterar'], ['muda', 'mudar'], ['corrige', 'corrigir']],
    o: ['o investimento Tesouro Selic', 'o ativo Tesouro Selic', 'a aplicação Tesouro Selic', 'um investimento'] }] },
  'excluir-ativo': { pedido: [{ v: V.apagar, o: ['o investimento Tesouro Selic', 'o ativo Tesouro Selic', 'a aplicação Tesouro Selic', 'um investimento'] }] },
  'aporte': {
    pedido: [
      { v: [['faz', 'fazer'], ['registra', 'registrar'], ['lança', 'lançar'], ['anota', 'anotar']], o: ['um aporte no Tesouro Selic', 'um aporte', 'um aporte de 500 no tesouro', 'um aporte de 200 no Tesouro Selic'] },
      { v: [['aporta', 'aportar']], o: ['500 no Tesouro Selic', '300 no tesouro', 'mais 100 no Tesouro Selic'] }
    ],
    frases: ['aportei 300 no Tesouro Selic', 'quero aportar']
  },
  'resgate': {
    pedido: [
      { v: [['faz', 'fazer'], ['registra', 'registrar'], ['lança', 'lançar'], ['anota', 'anotar']], o: ['um resgate do Tesouro Selic', 'um resgate', 'o resgate de 300 do tesouro', 'um resgate de 200 do Tesouro Selic'] },
      { v: [['resgata', 'resgatar']], o: ['300 do Tesouro Selic', '100 do tesouro', 'uma parte do Tesouro Selic'] }
    ],
    frases: ['resgatei 100 do Tesouro Selic', 'quero resgatar']
  },
  'valor-do-ativo': {
    pedido: [{ v: [['anota', 'anotar'], ['atualiza', 'atualizar'], ['coloca', 'colocar'], ['registra', 'registrar']],
      o: ['o valor de hoje do Tesouro Selic', 'o valor atual do investimento', 'o valor de hoje do tesouro', 'o valor atual do Tesouro Selic'] }],
    frases: ['o Tesouro Selic está valendo 5300']
  },
  'oferta-rf': {
    pedido: [{ v: [['anota', 'anotar'], ['registra', 'registrar'], ['cadastra', 'cadastrar'], ['salva', 'salvar']],
      o: ['uma oferta de renda fixa', 'uma oferta de CDB', 'a oferta do banco', 'uma oferta de LCI', 'uma oferta de CDB de 110% do CDI'] }]
  },
  'simulador-juros': { tela: ['o simulador de juros', 'o simulador de juros compostos', 'o simulador', 'a calculadora de juros compostos'],
    frases: ['simulador de juros', 'juros compostos', 'simular juros compostos', 'quero simular um investimento'] },
  'noticias': { tela: ['as notícias', 'as notícias de investimento', 'as notícias do mercado'], frases: ['notícias', 'notícias do mercado', 'tem notícia nova?'] },

  // ---------- Empreendedor ----------
  'empreendedor': { tela: ['o Empreendedor', 'a parte do empreendedor', 'o modo empreendedor'], frases: ['empreendedor', 'aba do empreendedor'] },
  'painel-empreendedor': { tela: ['o resumo do empreendedor', 'o painel geral', 'o painel do empreendedor', 'o resumo geral do empreendedor'],
    frases: ['painel do empreendedor', 'resumo do empreendedor'] },
  'lucro-empresa': { tela: ['o lucro da empresa', 'o lucro da minha empresa'], frases: ['lucro da empresa', 'lucro da minha empresa'] },

  // ---------- Serviços e Vendas ----------
  'servicos': { tela: ['os serviços', 'os serviços e vendas', 'as vendas', 'a parte de serviços e vendas'] },
  'registrar-servico': {
    pedido: [{ v: [['registra', 'registrar'], ['lança', 'lançar'], ['anota', 'anotar'], ['adiciona', 'adicionar'], ['cadastra', 'cadastrar']],
      o: ['um serviço', 'uma venda', 'um serviço novo', 'uma venda nova', 'um serviço para a Maria Exemplo', 'uma venda para o Cliente Exemplo'] }],
    frases: ['novo serviço', 'nova venda', 'fiz um serviço para a Maria Exemplo', 'vendi para o Cliente Exemplo']
  },
  'clientes': { tela: ['os clientes', 'a lista de clientes', 'os meus clientes', 'a carteira de clientes'] },
  'clientes-atrasados': { tela: ['os clientes atrasados', 'os clientes em atraso', 'os atrasados', 'a lista de clientes atrasados', 'os clientes que estão atrasados'] },
  'filtrar-clientes': {
    pedido: [{ v: [['filtra', 'filtrar']], o: ['os clientes', 'a lista de clientes', 'os clientes por valor', 'os clientes por data', 'os clientes pelo último registro'] },
      { v: [['ordena', 'ordenar']], o: ['os clientes por valor', 'os clientes por nome', 'a lista de clientes por data'] }],
    frases: ['filtro de clientes', 'abrir o filtro dos clientes']
  },
  'registros-negocio': { tela: ['os registros', 'a lista de registros', 'os meus registros', 'todos os registros'] },
  'novo-cliente': {
    pedido: [{ v: [['cadastra', 'cadastrar'], ['adiciona', 'adicionar'], ['cria', 'criar'], ['inclui', 'incluir'], ['registra', 'registrar']],
      o: ['um cliente', 'uma cliente', 'um cliente novo', 'uma cliente nova', 'mais um cliente', 'outro cliente'] }],
    frases: ['novo cliente', 'cliente novo', 'cadastrar o cliente Fulano de Tal', 'novo cliente Beltrano Exemplo 51999998888', 'cadastra a cliente Ciclana Exemplo',
      'adicionar o cliente Fulano Teste', 'tenho um cliente novo', 'cadastrar cliente Fulano telefone 51 99999-1234']
  },
  'ficha-cliente': { tela: ['a ficha da Maria Exemplo', 'a ficha do Cliente Exemplo', 'o cadastro da Maria Exemplo', 'a cliente Maria Exemplo', 'a ficha da cliente Maria Exemplo'],
    frases: ['ficha da Maria Exemplo', 'ficha do Cliente Exemplo'] },
  'editar-cliente': { pedido: [{ v: V.editar, o: ['o cadastro da Maria Exemplo', 'a cliente Maria Exemplo', 'o telefone da Maria Exemplo', 'o endereço do Cliente Exemplo',
    'os dados do Cliente Exemplo', 'um cliente'] }] },
  'excluir-cliente': { pedido: [{ v: V.apagar, o: ['a cliente Maria Exemplo', 'o cadastro da Maria Exemplo', 'a Maria Exemplo dos clientes', 'um cliente', 'o cadastro do Cliente Exemplo'] }] },
  'registrar-pagamento': {
    pedido: [
      { v: [['registra', 'registrar'], ['lança', 'lançar'], ['anota', 'anotar']], o: ['o pagamento da Maria Exemplo', 'o pagamento do Cliente Exemplo', 'um pagamento de cliente', 'o pagamento que a Maria Exemplo fez'] },
      { v: [['dá', 'dar']], o: ['baixa na parcela do Cliente Exemplo', 'baixa no pagamento da Maria Exemplo'] }
    ],
    frases: ['a Maria Exemplo me pagou 300', 'o Cliente Exemplo pagou 500', 'a Maria Exemplo pagou a parcela', 'o Cliente Exemplo pagou uma parcela']
  },
  'combinar-parcelas': {
    pedido: [{ v: [['combina', 'combinar'], ['faz', 'fazer'], ['monta', 'montar']],
      o: ['as parcelas da Maria Exemplo', 'um parcelamento para o Cliente Exemplo', 'o parcelamento da Maria Exemplo', 'as parcelas do Cliente Exemplo'] }],
    frases: ['dividir em parcelas o serviço da Maria Exemplo', 'parcelamento do Cliente Exemplo', 'a Maria Exemplo vai pagar em 3 vezes']
  },
  'orcamento-cliente': {
    pedido: [{ v: [['faz', 'fazer'], ['monta', 'montar'], ['cria', 'criar'], ['gera', 'gerar']],
      o: ['um orçamento para a Maria Exemplo', 'uma proposta para o Cliente Exemplo', 'um orçamento de serviço', 'um orçamento pro cliente'] }],
    frases: ['simular um serviço', 'simular um serviço para a Maria Exemplo', 'nova proposta para o Cliente Exemplo', 'preciso passar um orçamento pra Maria Exemplo']
  },
  'link-cliente': { pedido: [{ v: [['manda', 'mandar'], ['gera', 'gerar'], ['envia', 'enviar'], ['abre', 'abrir'], ['compartilha', 'compartilhar']],
    o: ['o link da Maria Exemplo', 'o link do Cliente Exemplo', 'o link de pagamentos da Maria Exemplo', 'o link do cliente'] }] },
  'pdf-cliente': { pedido: [{ v: [['gera', 'gerar'], ['faz', 'fazer'], ['manda', 'mandar'], ['abre', 'abrir'], ['tira', 'tirar']],
    o: ['o PDF da Maria Exemplo', 'o PDF do Cliente Exemplo', 'o PDF dos pagamentos da Maria Exemplo', 'o PDF do cliente', 'um PDF para a Maria Exemplo'] }] },
  'cobrar-whatsapp': {
    pedido: [
      { v: [['cobra', 'cobrar']], o: ['a Maria Exemplo', 'o Cliente Exemplo no WhatsApp', 'a Maria Exemplo pelo zap', 'o cliente atrasado'] },
      { v: [['lembra', 'lembrar']], o: ['a Maria Exemplo de pagar', 'o Cliente Exemplo da parcela', 'a Maria Exemplo do pagamento'] },
      { v: [['manda', 'mandar'], ['envia', 'enviar']], o: ['a cobrança pra Maria Exemplo', 'a cobrança no WhatsApp do Cliente Exemplo', 'um lembrete de pagamento pra Maria Exemplo',
        'a mensagem de cobrança pro Cliente Exemplo'] }
    ]
  },
  'whatsapp-cliente': {
    pedido: [
      { v: [['abre', 'abrir']], o: ['o WhatsApp da Maria Exemplo', 'o zap do Cliente Exemplo', 'a conversa da Maria Exemplo no WhatsApp'] },
      { v: [['chama', 'chamar']], o: ['a Maria Exemplo no WhatsApp', 'o Cliente Exemplo no zap', 'a Maria Exemplo no whats'] },
      { v: [['manda', 'mandar']], o: ['mensagem pra Maria Exemplo no WhatsApp', 'um zap pro Cliente Exemplo', 'um whats pra Maria Exemplo'] }
    ]
  },
  'rota-cliente': {
    pedido: [{ v: [['traça', 'traçar'], ['abre', 'abrir'], ['faz', 'fazer']], o: ['a rota até a Maria Exemplo', 'a rota pro Cliente Exemplo', 'o mapa até a casa da Maria Exemplo', 'a rota até o cliente'] },
      { v: [['mostra', 'mostrar']], o: ['o caminho até a Maria Exemplo', 'o caminho pra casa do Cliente Exemplo'], quem: 'app' }],
    frases: ['como chego na casa do Cliente Exemplo', 'endereço da Maria Exemplo no mapa']
  },
  'adiar-parcela': {
    pedido: [{ v: [['adia', 'adiar']], o: ['a parcela da Maria Exemplo', 'a parcela do Cliente Exemplo', 'a próxima parcela da Maria Exemplo', 'a parcela', 'a parcela atrasada do Cliente Exemplo'] }],
    frases: ['dar mais prazo pra Maria Exemplo', 'mais prazo para o Cliente Exemplo', 'o Cliente Exemplo pediu mais prazo', 'a Maria Exemplo vai atrasar, adia a parcela']
  },
  'cobrar-juros': {
    pedido: [
      { v: [['cobra', 'cobrar']], o: ['juros da Maria Exemplo', 'multa do Cliente Exemplo', 'juros na parcela atrasada', 'os juros do atraso do Cliente Exemplo'] },
      { v: [['coloca', 'colocar'], ['aplica', 'aplicar'], ['põe', 'pôr'], ['lança', 'lançar']], o: ['multa na parcela do Cliente Exemplo', 'juros na parcela atrasada', 'juros na parcela da Maria Exemplo', 'uma multa no atraso do Cliente Exemplo'] }
    ]
  },
  'nao-vai-pagar': {
    pedido: [{ v: [['dá', 'dar'], ['marca', 'marcar']], o: ['a parcela da Maria Exemplo como perdida', 'a parcela do Cliente Exemplo como perdida', 'a parcela como perdida'] }],
    frases: ['a Maria Exemplo não vai pagar', 'o Cliente Exemplo não vai mais pagar', 'levei calote do Cliente Exemplo', 'a parcela da Maria Exemplo está perdida',
      'tomei calote da Maria Exemplo', 'o Cliente Exemplo sumiu e não vai pagar']
  },
  'editar-parcela': { pedido: [{ v: [['edita', 'editar'], ['altera', 'alterar'], ['muda', 'mudar'], ['corrige', 'corrigir']],
    o: ['a parcela da Maria Exemplo', 'a parcela do Cliente Exemplo', 'o valor da parcela da Maria Exemplo', 'a data da parcela do Cliente Exemplo', 'o vencimento da parcela da Maria Exemplo', 'uma parcela'] }] },
  'resumo-atraso': { tela: ['o atraso da Maria Exemplo', 'o atraso do Cliente Exemplo', 'o resumo do atraso da Maria Exemplo', 'o resumo do atraso do Cliente Exemplo'] },
  'recados-clientes': { tela: ['os recados dos clientes', 'os recados', 'os meus recados', 'os recados que os clientes deixaram'],
    frases: ['recados', 'recados dos clientes', 'algum cliente deixou recado?'] },
  'mais-vendidos': { tela: ['os mais vendidos', 'a lista dos mais vendidos', 'os produtos mais vendidos'], frases: ['mais vendidos', 'o que mais vendeu?'] },
  'tipos-registro': {
    tela: ['os tipos de serviço', 'os tipos de venda', 'os tipos de registro'],
    pedido: [{ v: [['cria', 'criar'], ['adiciona', 'adicionar']], o: ['um tipo de serviço', 'um tipo de venda', 'um tipo de serviço novo'] },
      { v: [['edita', 'editar'], ['gerencia', 'gerenciar']], o: ['os tipos de serviço', 'os tipos de venda'] }],
    frases: ['tipos de serviço']
  },
  'taxas-maquininha': { tela: ['as taxas da maquininha', 'as taxas', 'a maquininha', 'as taxas da máquina de cartão'],
    pedido: [{ v: [['configura', 'configurar'], ['acerta', 'acertar']], o: ['as taxas da maquininha', 'a maquininha'] }],
    frases: ['taxas da maquininha', 'maquininha'] },
  'colar-taxas': { pedido: [{ v: [['cola', 'colar']], o: ['a tabela da maquininha', 'a tabela de taxas', 'a tabela das taxas da maquininha'] }] },
  'clientes-em-aberto': { tela: ['os clientes em aberto', 'os clientes que me devem', 'os clientes devendo', 'os clientes com parcela em aberto'] },
  'clientes-cai-hoje': { tela: ['os clientes que pagam hoje', 'as parcelas de hoje', 'os clientes de hoje', 'as parcelas que vencem hoje'] },
  'clientes-quitados': { tela: ['os clientes quitados', 'os quitados', 'os clientes que já pagaram tudo', 'os clientes em dia'] },
  'registros-vendas': { tela: ['os registros de vendas', 'as minhas vendas', 'a lista de vendas', 'as vendas que eu fiz'],
    pedido: [{ v: [['filtra', 'filtrar']], o: ['só as vendas', 'as vendas nos registros'] }] },
  'registros-servicos': { tela: ['os registros de serviços', 'os meus serviços', 'a lista de serviços', 'os serviços que eu fiz'],
    pedido: [{ v: [['filtra', 'filtrar']], o: ['só os serviços', 'os serviços nos registros'] }] },
  'recebidos-periodo': { tela: ['os recebidos', 'os pagamentos recebidos', 'os recebidos de novembro', 'os recebimentos dos clientes'],
    frases: ['recebidos', 'abre os recebidos do mês'] },
  'ver-orcamento': { tela: ['o orçamento da Maria Exemplo', 'a proposta da Maria Exemplo', 'os orçamentos da Maria Exemplo', 'a proposta que fiz pra Maria Exemplo'] },
  'desfazer-adiamento': {
    pedido: [
      { v: [['desfaz', 'desfazer'], ['cancela', 'cancelar'], ['tira', 'tirar']], o: ['o adiamento da parcela', 'o adiamento do Cliente Exemplo', 'o adiamento', 'o adiamento da parcela do Cliente Exemplo'] },
      { v: [['volta', 'voltar']], o: ['a parcela adiada do Cliente Exemplo', 'a parcela adiada'] }
    ]
  },

  // ---------- Uber e Corridas ----------
  'uber': { tela: ['o Uber', 'o Uber e Corridas', 'as corridas', 'a parte do Uber', 'o módulo do Uber'] },
  'uber-manutencao': { tela: ['a manutenção', 'a manutenção do carro', 'a manutenção do Uber'], frases: ['manutenção do carro', 'manutenção'] },
  'uber-gastos': { tela: ['os gastos do carro', 'os gastos com o carro', 'os gastos do Uber'] },
  'uber-registro-dia': {
    pedido: [{ v: [['fecha', 'fechar'], ['registra', 'registrar']], o: ['o dia', 'o dia no Uber', 'o dia do Uber', 'o dia de trabalho'] },
      { v: [['lança', 'lançar'], ['registra', 'registrar'], ['anota', 'anotar']], o: ['os ganhos do dia', 'os ganhos do dia no Uber'] }],
    frases: ['novo registro do dia', 'novo registro no uber', 'fechar o dia de hoje', 'quero fechar o dia']
  },
  'uber-corrida': {
    pedido: [{ v: [['registra', 'registrar'], ['anota', 'anotar'], ['lança', 'lançar'], ['adiciona', 'adicionar']],
      o: ['uma corrida', 'uma corrida avulsa', 'uma corrida particular', 'uma corrida nova', 'mais uma corrida'] }],
    frases: ['registrar corrida de 30', 'anotar uma corrida de 25', 'nova corrida', 'corrida particular de 50 pra lançar']
  },
  'uber-abastecimento': {
    pedido: [{ v: [['registra', 'registrar'], ['anota', 'anotar'], ['lança', 'lançar'], ['adiciona', 'adicionar']], o: ['um abastecimento', 'um abastecimento do carro', 'o abastecimento'] }],
    frases: ['registrar o abastecimento', 'anotar abastecimento', 'novo abastecimento', 'abasteci o carro, quero registrar']
  },
  'uber-despesa': {
    pedido: [{ v: [['registra', 'registrar'], ['anota', 'anotar'], ['lança', 'lançar'], ['adiciona', 'adicionar']],
      o: ['uma lavagem', 'um pedágio', 'uma despesa do carro', 'uma despesa do Uber', 'a lavagem do carro'] }],
    frases: ['nova despesa do carro', 'paguei pedágio, quero anotar']
  },
  'jornada-iniciar': {
    pedido: [{ v: [['começa', 'começar'], ['inicia', 'iniciar'], ['abre', 'abrir'], ['liga', 'ligar']], o: ['a jornada', 'o cronômetro', 'o turno', 'a jornada de trabalho', 'o expediente'] }],
    frases: ['bater o ponto', 'vou começar a trabalhar, inicia a jornada']
  },
  'jornada-pausar': {
    pedido: [{ v: [['pausa', 'pausar']], o: ['a jornada', 'o cronômetro', 'o turno', 'a jornada de trabalho'] },
      { v: [['retoma', 'retomar'], ['continua', 'continuar']], o: ['a jornada', 'o cronômetro', 'o turno'] }],
    frases: ['vou almoçar, pausa a jornada', 'voltei, retoma a jornada']
  },
  'jornada-encerrar': {
    pedido: [{ v: [['encerra', 'encerrar'], ['termina', 'terminar'], ['fecha', 'fechar'], ['finaliza', 'finalizar'], ['para', 'parar']],
      o: ['a jornada', 'o cronômetro', 'o turno', 'a jornada de trabalho', 'o expediente'] }],
    frases: ['acabei por hoje, encerra a jornada', 'fim do expediente, fecha a jornada']
  },
  'uber-tempo-dia': { tela: ['o tempo trabalhado', 'o tempo trabalhado hoje', 'as horas trabalhadas', 'o tempo do dia'], frases: ['tempo trabalhado', 'horas trabalhadas'] },
  'uber-proximas-trocas': { tela: ['as próximas trocas', 'as próximas trocas do carro', 'a próxima troca', 'a próxima troca de óleo'], frases: ['próximas trocas'] },
  'uber-item-manutencao': { pedido: [{ v: V.cadastrar, o: ['um item de manutenção', 'um item de manutenção do carro', 'outro item de manutenção'] }] },
  'uber-anotar-carro': {
    pedido: [{ v: [['anota', 'anotar'], ['registra', 'registrar']], o: ['algo no carro', 'uma nota no carro', 'uma observação do carro', 'um problema no carro', 'um barulho no carro'] }]
  },
  'registrar-troca': {
    pedido: [{ v: [['registra', 'registrar'], ['anota', 'anotar'], ['lança', 'lançar']],
      o: ['a troca de óleo', 'a troca do filtro de ar', 'a troca do óleo e filtro', 'a troca do filtro de combustível'] }],
    frases: ['troquei o óleo', 'troquei o filtro de ar', 'troquei o óleo hoje', 'fiz a troca de óleo', 'troquei o óleo do carro hoje']
  },
  'uber-historico': { tela: ['o histórico do Uber', 'os registros do Uber', 'o histórico das corridas', 'os registros das corridas'] },

  // ---------- Venda de Doces ----------
  'doces': { tela: ['os doces', 'a venda de doces', 'a parte dos doces', 'o módulo de doces'] },
  'doces-entregas': { tela: ['as entregas', 'as entregas dos doces', 'a lista de entregas'] },
  'doces-prestacao': { tela: ['as prestações de contas', 'as prestações', 'as prestações dos vendedores'] },
  'doces-produtos': { tela: ['os produtos', 'os produtos dos doces', 'a lista de produtos'] },
  'doces-fornecedor': { tela: ['o fornecedor', 'os fornecedores', 'o fornecedor dos doces'], frases: ['fornecedor', 'fornecedor dos doces'] },
  'novo-vendedor': {
    pedido: [{ v: V.cadastrar, o: ['um vendedor', 'uma vendedora', 'um revendedor', 'uma revendedora', 'uma vendedora nova', 'mais um vendedor'] }],
    frases: ['novo vendedor', 'nova vendedora', 'tenho uma vendedora nova']
  },
  'ficha-vendedor': { tela: ['a vendedora Ana Exemplo', 'a ficha da vendedora Ana Exemplo', 'a revendedora Ana Exemplo'] },
  'editar-vendedor': { pedido: [{ v: V.editar, o: ['a vendedora Ana Exemplo', 'o cadastro da vendedora Ana Exemplo', 'o telefone da vendedora Ana Exemplo', 'um vendedor'] }] },
  'excluir-vendedor': { pedido: [{ v: V.apagar, o: ['a vendedora Ana Exemplo', 'a revendedora Ana Exemplo', 'o cadastro da vendedora Ana Exemplo', 'um vendedor'] }] },
  'nova-entrega': {
    pedido: [{ v: [['registra', 'registrar'], ['lança', 'lançar'], ['anota', 'anotar'], ['faz', 'fazer']],
      o: ['uma entrega', 'uma entrega de doces', 'uma entrega para a Ana Exemplo', 'uma entrega nova', 'uma entrega de brigadeiro'] }],
    frases: ['nova entrega', 'entreguei 30 brigadeiros pra Ana Exemplo']
  },
  'fazer-prestacao': {
    pedido: [
      { v: [['faz', 'fazer'], ['registra', 'registrar'], ['lança', 'lançar']], o: ['a prestação de contas da Ana Exemplo', 'a prestação de contas', 'o acerto com a Ana Exemplo', 'uma prestação de contas'] },
      { v: [['acerta', 'acertar']], o: ['as contas com a Ana Exemplo', 'as contas com a vendedora'] }
    ],
    frases: ['acertar as contas com a vendedora Ana Exemplo']
  },
  'pagamento-vendedor': {
    pedido: [{ v: [['registra', 'registrar'], ['lança', 'lançar'], ['anota', 'anotar']], o: ['o pagamento da vendedora Ana Exemplo', 'o pagamento do vendedor', 'o pagamento da revendedora Ana Exemplo'] }],
    frases: ['a vendedora Ana Exemplo pagou', 'a revendedora me pagou', 'a vendedora me pagou 50']
  },
  'lembrar-vendedor': {
    pedido: [{ v: [['lembra', 'lembrar'], ['cobra', 'cobrar']], o: ['a vendedora Ana Exemplo', 'o vendedor', 'a revendedora Ana Exemplo'] },
      { v: [['manda', 'mandar']], o: ['um lembrete pra vendedora Ana Exemplo', 'uma cobrança pra vendedora'] }]
  },
  'novo-produto': { pedido: [{ v: V.cadastrar, o: ['um produto', 'um produto novo', 'um doce', 'um doce novo', 'mais um produto'] }], frases: ['novo produto', 'novo doce'] },
  'ajustar-estoque-doce': {
    pedido: [{ v: [['ajusta', 'ajustar'], ['corrige', 'corrigir'], ['acerta', 'acertar']], o: ['o estoque do Brigadeiro', 'o estoque do produto', 'o estoque dos doces', 'o estoque do produto Brigadeiro'] }]
  },
  'compra-fornecedor': {
    pedido: [{ v: [['registra', 'registrar'], ['lança', 'lançar'], ['anota', 'anotar'], ['adiciona', 'adicionar']],
      o: ['uma compra do fornecedor', 'a compra do fornecedor', 'uma compra no fornecedor', 'a compra de doces do fornecedor'] }]
  },
  'custo-operacional': {
    tela: ['os custos operacionais', 'o custo operacional'],
    pedido: [{ v: [['lança', 'lançar'], ['registra', 'registrar'], ['anota', 'anotar'], ['adiciona', 'adicionar']], o: ['um custo operacional', 'um custo operacional dos doces'] }]
  },
  'custo-total-doces': { tela: ['o custo total', 'o custo total dos doces'], frases: ['custo total dos doces', 'custo total'] },
  'membro-doces': {
    pedido: [{ v: [['adiciona', 'adicionar'], ['cadastra', 'cadastrar'], ['inclui', 'incluir'], ['coloca', 'colocar'], ['põe', 'pôr']],
      o: ['um membro', 'um sócio', 'uma sócia', 'um membro nos doces', 'uma sócia na venda de doces'] }]
  },
  'divisao-lucro': { tela: ['a divisão do lucro', 'a minha parte', 'a minha parte do lucro', 'a divisão do lucro dos doces'],
    frases: ['divisão do lucro', 'minha parte do lucro dos doces'] },
  'convidar-doces': {
    pedido: [{ v: [['convida', 'convidar']], o: ['alguém para os doces', 'uma sócia para a venda de doces', 'alguém pra vender doces comigo', 'uma pessoa para a venda de doces'] },
      { v: [['manda', 'mandar'], ['envia', 'enviar']], o: ['o convite para a venda de doces', 'um convite pros doces', 'o convite da venda de doces'] }]
  },

  // ---------- Estoque e Ferramentas ----------
  'estoque': { tela: ['o estoque', 'o estoque e ferramentas', 'a parte do estoque', 'o meu estoque'] },
  'estoque-ferramentas': { tela: ['as ferramentas', 'as minhas ferramentas', 'a lista de ferramentas'] },
  'estoque-consumiveis': { tela: ['os consumíveis', 'os materiais', 'a lista de materiais', 'os meus materiais'] },
  'estoque-obras': { tela: ['as obras', 'as minhas obras', 'a lista de obras'] },
  'novo-item-estoque': { pedido: [{ v: [['cadastra', 'cadastrar'], ['adiciona', 'adicionar'], ['inclui', 'incluir'], ['registra', 'registrar']],
    o: ['uma ferramenta', 'um material', 'um consumível', 'uma ferramenta nova', 'um material novo'] }] },
  'registrar-uso': {
    pedido: [{ v: [['registra', 'registrar'], ['anota', 'anotar']], o: ['o uso', 'o uso do material', 'o uso da ferramenta', 'o uso da Furadeira', 'o uso do Cimento'] }],
    frases: ['usei a Furadeira hoje', 'usei material hoje', 'usei o Cimento hoje', 'registrar que usei a Furadeira']
  },
  'entrada-estoque': {
    pedido: [{ v: [['registra', 'registrar'], ['lança', 'lançar'], ['faz', 'fazer'], ['dá', 'dar']],
      o: ['uma entrada no estoque', 'a entrada do Cimento no estoque', 'entrada no estoque', 'a entrada de material no estoque'] }],
    frases: ['chegou mais cimento, dá entrada no estoque']
  },
  'ficha-item': { tela: ['a ficha da Furadeira', 'a ficha do Cimento', 'o item Cimento do estoque', 'a ferramenta Furadeira'] },
  'estimar-obra': {
    pedido: [{ v: [['estima', 'estimar'], ['calcula', 'calcular']], o: ['o custo da obra', 'o material da obra', 'a obra'] },
      { v: [['faz', 'fazer']], o: ['uma estimativa da obra', 'a estimativa de uma obra'] }],
    frases: ['estimativa da obra', 'estimar quanto vai a obra']
  },
  'obra-de-hoje': {
    tela: ['a obra de hoje'],
    pedido: [{ v: [['escolhe', 'escolher'], ['muda', 'mudar'], ['troca', 'trocar'], ['define', 'definir']], o: ['a obra de hoje'] }]
  },

  // ---------- Contas de casa ----------
  'contas-de-casa': { tela: ['as contas de casa', 'a divisão das contas', 'as contas da casa'], frases: ['contas de casa', 'divisão das contas'] },
  'nova-conta-casa': { pedido: [{ v: [['cadastra', 'cadastrar'], ['adiciona', 'adicionar'], ['lança', 'lançar'], ['cria', 'criar']],
    o: ['uma conta de casa', 'uma conta da casa', 'a conta de luz da casa', 'a conta de água da casa'] }] },
  'pessoa-da-casa': { pedido: [{ v: [['coloca', 'colocar'], ['põe', 'pôr'], ['adiciona', 'adicionar'], ['inclui', 'incluir']],
    o: ['uma pessoa na casa', 'uma pessoa na divisão da casa', 'uma pessoa nas contas da casa', 'outra pessoa na divisão das contas'] }] },
  'mercado-casa': { tela: ['o mercado da casa', 'as compras de mercado', 'as compras do mercado'] },
  'nota-mercado': {
    pedido: [
      { v: [['lê', 'ler']], o: ['a nota do mercado', 'o cupom do mercado', 'a nota fiscal do mercado'], quem: 'app' },
      { v: [['tira', 'tirar'], ['manda', 'mandar']], o: ['a foto da nota do mercado', 'uma foto do cupom do mercado'] },
      { v: [['lança', 'lançar']], o: ['a nota do mercado', 'o cupom do mercado'] }
    ]
  },
  'mercado-sem-foto': { pedido: [{ v: [['lança', 'lançar'], ['registra', 'registrar'], ['anota', 'anotar']],
    o: ['uma compra de mercado sem foto', 'o mercado sem foto', 'a compra do mercado sem foto'] }] },

  // ---------- Relatórios ----------
  'rel-resumo': { tela: ['o resumo executivo', 'o relatório resumo executivo', 'o relatório do resumo executivo'],
    pedido: [{ v: [['gera', 'gerar'], ['baixa', 'baixar'], ['tira', 'tirar']], o: ['o resumo executivo', 'o relatório resumo executivo'] }] },
  'rel-fluxo': { tela: ['o fluxo de caixa', 'o relatório de fluxo de caixa'],
    pedido: [{ v: [['gera', 'gerar'], ['baixa', 'baixar'], ['tira', 'tirar']], o: ['o fluxo de caixa', 'o relatório de fluxo de caixa'] }] },
  'rel-investimentos': { tela: ['o relatório de investimentos', 'o relatório dos investimentos', 'o PDF da carteira'],
    pedido: [{ v: [['gera', 'gerar'], ['baixa', 'baixar'], ['tira', 'tirar']], o: ['o relatório de investimentos', 'o PDF da carteira'] }] },
  'rel-clientes': { tela: ['o relatório de clientes', 'o relatório dos clientes', 'o relatório de clientes e cobranças'],
    pedido: [{ v: [['gera', 'gerar'], ['baixa', 'baixar'], ['tira', 'tirar']], o: ['o relatório de clientes', 'o relatório dos clientes'] }] },
  'rel-ir': { tela: ['o relatório do imposto de renda', 'o apoio ao imposto de renda', 'o relatório do IRPF'],
    pedido: [{ v: [['gera', 'gerar'], ['baixa', 'baixar'], ['tira', 'tirar']], o: ['o relatório do imposto de renda', 'o relatório do IRPF'] }],
    frases: ['imposto de renda', 'declaração do imposto de renda', 'preciso fazer o imposto de renda'] },
  'relatorios': { tela: ['os relatórios', 'os relatórios em PDF', 'a lista de relatórios'] },

  // ---------- Seus dados e conta ----------
  'proteja-dados': { tela: ['a proteção dos dados', 'a segurança dos dados', 'a segurança', 'a proteção dos meus dados'],
    frases: ['proteja seus dados', 'segurança', 'quero proteger meus dados'] },
  'senha-dos-dados': {
    tela: ['a senha dos dados', 'a senha dos meus dados', 'a criptografia'],
    pedido: [{ v: [['liga', 'ligar'], ['ativa', 'ativar'], ['coloca', 'colocar']], o: ['a senha dos dados', 'a criptografia', 'uma senha nos dados'] }],
    frases: ['criptografar os dados', 'cifrar os meus dados']
  },
  'backup': { tela: ['o backup', 'o backup no celular', 'a cópia de segurança'], frases: ['backup', 'cópia de segurança'] },
  'restaurar-backup': { pedido: [{ v: [['restaura', 'restaurar']], o: ['um backup', 'o backup', 'a cópia de segurança', 'os dados do backup', 'o backup de ontem'] }] },
  'backup-nuvem': { tela: ['o backup na nuvem', 'o backup da nuvem'], pedido: [{ v: [['liga', 'ligar'], ['ativa', 'ativar']], o: ['o backup na nuvem'] }] },
  'fazer-backup-agora': {
    pedido: [{ v: [['faz', 'fazer'], ['gera', 'gerar'], ['cria', 'criar']], o: ['um backup', 'um backup com senha', 'o backup', 'um backup dos meus dados'] },
      { v: [['salva', 'salvar']], o: ['um backup', 'um backup com senha'] }]
  },
  'trocar-senha-dados': { pedido: [{ v: [['troca', 'trocar'], ['muda', 'mudar'], ['altera', 'alterar']],
    o: ['a senha dos dados', 'a senha do cofre', 'a minha senha dos dados', 'a senha de proteção dos dados'] }] },
  'volta-no-tempo': { tela: ['o volta no tempo', 'as cópias por dia', 'os instantâneos'],
    frases: ['voltar os dados para uma cópia', 'voltar para uma data', 'volta no tempo', 'quero voltar meus dados para ontem'] },
  'exportar-csv': { pedido: [{ v: [['exporta', 'exportar'], ['baixa', 'baixar'], ['gera', 'gerar']], o: ['o CSV', 'a planilha', 'os dados em CSV', 'um CSV', 'uma planilha com tudo'] }] },
  'historico-saldo': { tela: ['o histórico do saldo', 'o histórico dos meus números'],
    frases: ['de onde veio cada mudança', 'de onde veio essa mudança', 'histórico do saldo', 'por que meu saldo mudou?'] },
  'trazer-outra-conta': { pedido: [{ v: [['traz', 'trazer'], ['puxa', 'puxar'], ['passa', 'passar']], o: ['os dados de outra conta', 'dados de outra conta', 'os dados da minha outra conta'] }],
    frases: ['trazer dados', 'trazer os dados'] },
  'preferencias': { tela: ['as preferências', 'as configurações', 'as minhas preferências'], frases: ['mudar o meu nome', 'trocar o meu nome', 'configurações'] },
  'sincronizar': { pedido: [{ v: [['sincroniza', 'sincronizar']], o: ['os dados', 'tudo', 'com a nuvem', 'o app', 'meus dados'] }], frases: ['sincronizar agora', 'sincroniza'] },
  'esconder-valores': { pedido: [{ v: [['esconde', 'esconder'], ['oculta', 'ocultar']], o: ['os valores', 'os saldos', 'os números', 'os valores da tela', 'meu saldo'] }],
    frases: ['modo privado', 'liga o modo privado'] },
  'mostrar-valores': { pedido: [{ v: [['mostra', 'mostrar'], ['exibe', 'exibir']], o: ['os valores', 'os saldos', 'os números', 'os valores da tela', 'os valores escondidos'] }],
    frases: ['mostra os valores de novo', 'desliga o modo privado'] },
  'novidades': { tela: ['as novidades', 'as novidades da versão', 'a última atualização'], frases: ['novidades', 'o que mudou no app', 'o que tem de novo no app?'] },
  'pro': { tela: ['o Finanz PRO', 'o premium', 'o plano PRO', 'o PRO'], frases: ['Finanz PRO', 'quero assinar o PRO'] },
  'baixar-apk': { pedido: [{ v: [['baixa', 'baixar'], ['instala', 'instalar']], o: ['o APK', 'o app para Android', 'o aplicativo no Android', 'o app no celular'] }] },
  'guia': { tela: ['o guia', 'o tutorial', 'o guia do Finanz'], frases: ['como o Finanz funciona', 'guia', 'tutorial'] },
  'termos': { tela: ['os termos', 'os termos de uso'], frases: ['termos de uso'] },
  'privacidade': { tela: ['a privacidade', 'a política de privacidade'], frases: ['política de privacidade'] },
  'criar-categoria': {
    pedido: [{ v: [['cria', 'criar'], ['adiciona', 'adicionar'], ['inclui', 'incluir'], ['cadastra', 'cadastrar']],
      o: ['uma categoria', 'uma categoria nova', 'uma categoria de despesa', 'uma categoria de receita', 'mais uma categoria'] }],
    frases: ['criar categoria pets', 'nova categoria Academia', 'criar a categoria Viagens', 'nova categoria']
  },
  'renomear-categoria': {
    pedido: [{ v: [['renomeia', 'renomear']], o: ['a categoria Alimentação', 'a categoria Transporte', 'a categoria Moradia'] },
      { v: [['muda', 'mudar'], ['troca', 'trocar'], ['altera', 'alterar']], o: ['o nome da categoria Alimentação', 'o nome da categoria Transporte', 'o nome da categoria Moradia'] }]
  },
  'excluir-categoria': { pedido: [{ v: [['exclui', 'excluir'], ['apaga', 'apagar'], ['deleta', 'deletar'], ['remove', 'remover']],
    o: ['a categoria Alimentação', 'a categoria Transporte', 'a categoria Moradia', 'uma categoria'] }] },
  'inicio': { tela: ['o início', 'a tela inicial', 'a página inicial', 'a visão geral'], frases: ['voltar pro início', 'volta para o início', 'tela inicial', 'home'] },
  'mais': { tela: ['o menu Mais', 'a aba Mais', 'a tela Mais'] },
  'sair-da-conta': {
    pedido: [{ v: [['desloga', 'deslogar']], o: ['a minha conta', 'do app', 'da conta'] }, { v: [['sai', 'sair']], o: ['da conta', 'da minha conta', 'do app'], quem: 'eu' }],
    frases: ['sair da conta', 'deslogar', 'logout', 'sair do app', 'me desloga', 'faz logout', 'quero fazer logout', 'desconectar a minha conta']
  },
  'apagar-tudo': {
    pedido: [{ v: [['apaga', 'apagar'], ['zera', 'zerar'], ['limpa', 'limpar']], o: ['todos os dados', 'todos os meus dados', 'tudo do app'] },
      { v: [['zera', 'zerar']], o: ['o app', 'tudo'] }]
  },

  // ---------- A própria conversa ----------
  'minimizar-chat': {
    pedido: [{ v: [['minimiza', 'minimizar']], o: ['o chat', 'a conversa', 'esse chat', 'a janela do chat'] },
      { v: [['diminui', 'diminuir'], ['recolhe', 'recolher'], ['esconde', 'esconder']], o: ['o chat', 'a conversa'] }],
    frases: ['minimizar', 'minimiza']
  },
  'sair-do-chat': {
    pedido: [{ v: [['fecha', 'fechar'], ['encerra', 'encerrar']], o: ['o chat', 'a conversa', 'esse chat', 'a janela do chat'] },
      { v: [['sai', 'sair']], o: ['do chat', 'da conversa'], quem: 'eu' }],
    frases: ['sair do chat', 'tchau, fecha o chat']
  },
  'apagar-conversa': { pedido: [{ v: [['apaga', 'apagar'], ['limpa', 'limpar'], ['exclui', 'excluir'], ['zera', 'zerar']], o: ['a conversa', 'o chat', 'as mensagens', 'essa conversa', 'o histórico do chat'] }] },
  'foto-da-nota': {
    pedido: [
      { v: [['manda', 'mandar'], ['envia', 'enviar'], ['anexa', 'anexar']], o: ['uma foto da nota', 'a foto do comprovante', 'uma foto do cupom', 'o print do comprovante', 'a nota fiscal'] },
      { v: [['tira', 'tirar']], o: ['uma foto da nota', 'foto do comprovante', 'uma foto do cupom fiscal'] },
      { v: [['lê', 'ler']], o: ['a nota fiscal', 'o comprovante', 'o cupom fiscal'], quem: 'app' }
    ]
  },
  'nao-entendidas': {
    pedido: [{ v: [['mostra', 'mostrar'], ['lista', 'listar']], o: ['o que você não entendeu', 'as frases que você não entendeu', 'o que o chat ainda não sabe', 'as perguntas que você não soube', 'o que você não aprendeu'], quem: 'app' }],
    frases: ['o que você não entendeu', 'o que você ainda não sabe', 'quais frases você não entendeu', 'o que o chat não entendeu', 'coisas que você não aprendeu',
      'o que vc nao entendeu', 'abre as não entendidas', 'o que você ainda não aprendeu?', 'perguntas que você não soube responder'],
    semComo: true
  },
  'o-que-posso-perguntar': {
    pedido: [{ v: [['mostra', 'mostrar'], ['diz', 'dizer'], ['lista', 'listar']], o: ['o que posso perguntar', 'o que eu posso pedir', 'exemplos de perguntas', 'o que eu consigo perguntar'], quem: 'app' }],
    frases: ['o que posso perguntar', 'o que eu posso te pedir', 'o que eu consigo perguntar', 'me dá exemplos de perguntas', 'exemplos de pergunta', 'o que dá pra perguntar',
      'o que posso falar', 'o que eu posso perguntar aqui', 'o que posso te perguntar?'],
    semComo: true
  },
  'algo-errado': {
    pedido: [{ v: [['corrige', 'corrigir'], ['revisa', 'revisar'], ['conserta', 'consertar']], o: ['a sua resposta', 'essa resposta', 'a resposta errada'] }],
    frases: ['isso está errado', 'você errou', 'resposta errada', 'essa resposta está errada', 'vc errou', 'não é isso', 'não era isso', 'isso deu errado',
      'você se enganou', 'ta errado isso', 'isso ficou errado', 'sua resposta está errada', 'não é bem isso'],
    semComo: true
  }
};

export function frasesDasFuncoes() {
  return Object.keys(FRASES).map((id) => ({ id, frases: gerar(FRASES[id]) }));
}
