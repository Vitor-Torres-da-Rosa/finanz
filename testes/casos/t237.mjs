// Revisão geral de 22/12/2026: os "i" que faltavam (regra do CLAUDE.md,
// "parte nova que precisa de explicação ganha o seu 'i'"). Cada um existe,
// abre com o título certo e cabe na tela. E a Cobrança passa a mostrar em
// cada parcela o que falta nela (com juros, sem o que já entrou), para a
// soma das linhas bater com o "Em atraso" de cima e com a mensagem do
// WhatsApp. Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch: true })).newPage();
const erros = [];
page.on('pageerror', e => { erros.push(e.message); console.log('PAGEERROR:', e.message); });
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const reais = (t) => Number(String(t).replace(/[^\d,]/g, '').replace(',', '.'));

await page.clock.setFixedTime(new Date(2026, 11, 22, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Fulana'); await c.nth(1).fill('t237-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const banco = m + 'bc', cli = m + 'cl', sv = m + 'sv';
  const L = (id, tipo, valor, descricao, data, cat) => ({ id: m + id, tipo, valor, descricao, categoria: cat || 'Outros', data, contaId: banco });
  const parcelas = [], pagamentos = [];
  // Reforma Exemplo: 6x R$ 1.000 de julho a dezembro, juros de 2% ao mês.
  // Pagas as quatro primeiras; novembro (5 de 6) tem R$ 400 recebidos;
  // novembro e dezembro estão vencidas.
  for (let i = 0; i < 6; i++) {
    const venc = '2026-' + String(7 + i).padStart(2, '0') + '-15';
    const p = { id: m + 'p' + i, clienteId: cli, servicoId: sv, numero: i + 1, total: 6, valor: 100000, vencimento: venc, minimo: 0, jurosAtraso: 2, quitadaEm: '', pagamentoId: '' };
    parcelas.push(p);
  }
  for (let i = 0; i < 4; i++) {
    const g = { id: m + 'g' + i, clienteId: cli, servicoId: sv, valor: 100000, data: parcelas[i].vencimento, parcelaId: parcelas[i].id, lancamentoId: '', obs: 'pix' };
    pagamentos.push(g); parcelas[i].quitadaEm = g.data;
  }
  pagamentos.push({ id: m + 'gx', clienteId: cli, servicoId: sv, valor: 40000, data: '2026-11-20', parcelaId: parcelas[4].id, lancamentoId: '', obs: 'pix' });
  const dados = {
    perfil: { nome: 'Fulana', metaEconomia: 20, reservaMeses: 6, idadeAtual: 35, idadeAposentadoria: 65, aporteMensal: 50000, rendimentoAnual: 8 },
    contas: [{ id: banco, nome: 'Banco Exemplo', tipo: 'Conta corrente', saldoInicial: 400000 }],
    lancamentos: [L('a', 'entrada', 500000, 'SALARIO EXEMPLO', '2026-12-05', 'Trabalho'),
                  L('b', 'saida', 120000, 'ALUGUEL EXEMPLO', '2026-12-10', 'Moradia'),
                  L('c', 'saida', 100000, 'ALUGUEL EXEMPLO', '2026-11-10', 'Moradia'),
                  L('d', 'saida', 90000, 'ALUGUEL EXEMPLO', '2026-10-10', 'Moradia')],
    ativos: [{ id: m + 'at', nome: 'Tesouro Selic Exemplo', classe: 'Renda Fixa', aplicado: 500000, historico: [{ data: '2026-09-01', valor: 500000 }, { data: '2026-12-22', valor: 523000 }] }],
    clientes: [{ id: cli, nome: 'Cliente Exemplo', telefone: '(51) 90000-0000', endereco: '', obs: '', whatsapp: true }],
    servicos: [{ id: sv, clienteId: cli, nome: 'Reforma Exemplo', tipo: 'Serviço', valor: 600000, data: '2026-07-01', obs: '', despesas: [] }],
    parcelas, pagamentos };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

// Abre o "i", lê o quadro, confere que o "i" e o quadro cabem na tela, fecha.
let n = 0;
async function info(onde, chave, titulo, extra) {
  n += 1;
  const b = page.locator('[data-dica="' + chave + '"]:visible').first();
  const tem = (await page.locator('[data-dica="' + chave + '"]').count()) > 0;
  if (!tem) { conferir(n + '. ' + onde + ': tem o "i" ' + chave, false, 'não achou'); return ''; }
  await b.scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  await b.click(); await page.waitForTimeout(700);
  const pop = limpo(await page.textContent('.dica-pop').catch(() => ''));
  const caixa = await b.boundingBox();
  const cabe = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  const quadro = await page.locator('.dica-pop').boundingBox().catch(() => null);
  const ok = pop.startsWith(titulo) && caixa && caixa.x >= 0 && caixa.x + caixa.width <= 390 && cabe &&
    quadro && quadro.x >= 0 && quadro.x + quadro.width <= 390 && (!extra || extra.test(pop));
  conferir(n + '. ' + onde + ': o "i" abre "' + titulo + '" e cabe na tela', ok, ok ? undefined : pop.slice(0, 160) + ' · ' + JSON.stringify(caixa) + ' · ' + cabe);
  await page.screenshot({ path: dir + '/z237-' + chave.replace(/\./g, '-') + '.png' });
  await page.mouse.click(20, 830); await page.waitForTimeout(700);
  return pop;
}
async function fecharFolhas() {
  for (let i = 0; i < 5 && (await page.locator('#cortina.aberta').count()); i++) { await page.goBack().catch(() => {}); await page.waitForTimeout(600); }
}

// ---- Transações ----
await page.click('#navegacao button:has-text("Transações")'); await page.waitForTimeout(1000);
await info('Transações', 'transacoes.saldo', 'Saldo do período', /Transferência entre contas suas não conta/);

// ---- Investir ----
await page.click('#navegacao button:has-text("Investir")'); await page.waitForTimeout(1000);
await info('Investir', 'investir.total', 'Total investido', /último valor anotado/);
await page.click('#telaInvestimentos button:has-text("Alocação")').catch(() => {}); await page.waitForTimeout(700);
await info('Investir · Alocação', 'investir.alocacao', 'Alocação por classe');

// ---- Planejar: reserva e aposentadoria ----
await page.click('#navegacao button:has-text("Planejar")'); await page.waitForTimeout(1000);
await page.locator('.cartao-topo:has-text("Reserva de emergência") .cartao-acao:has-text("Ajustar")').first().click(); await page.waitForTimeout(1000);
await info('Reserva de emergência', 'planejar.reserva.folha', 'Reserva ideal', /média das suas saídas dos últimos 3 meses/);
await fecharFolhas();
await page.locator('.cartao-topo:has-text("Aposentadoria") .cartao-acao:has-text("Ajustar")').first().click(); await page.waitForTimeout(1000);
await info('Aposentadoria', 'planejar.aposentadoria.folha', 'Projeção da aposentadoria', /Vale hoje/);
// A conta refaz o quadro a cada número: continua um "i" só.
await page.locator('#folha input').nth(3).fill('600').catch(() => {}); await page.waitForTimeout(400);
conferir((++n) + '. mudando o aporte, o quadro segue com um "i" só', (await page.locator('#folha [data-dica="planejar.aposentadoria.folha"]').count()) === 1);
await fecharFolhas();

// ---- Início: contas de casa ----
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(1000);
await page.locator('#telaInicio button:has-text("+ Contas de casa")').first().click(); await page.waitForTimeout(1000);
await info('Contas de casa', 'casa.divisao', 'Contas de casa', /não entra nas suas despesas/);
await page.click('#folha .abas-casa button:has-text("Mercado")'); await page.waitForTimeout(800);
await info('Mercado da casa', 'casa.mercado', 'Mercado da casa', /Tirar foto da nota/);
await fecharFolhas();

// ---- Empreendedor ----
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(600);
await page.click('#telaInicio .segmentos button:has-text("Empreendedor")'); await page.waitForTimeout(900);
await page.click('#telaInicio .cartao-resumo-emp'); await page.waitForTimeout(900);
await info('Painel', 'empreendedor.painel', 'Painel do Empreendedor', /entra uma vez só/);
await info('Painel · Por módulo', 'empreendedor.porModulo', 'Por módulo');
await page.goBack(); await page.waitForTimeout(900);

await page.click('#telaInicio [data-modulo="uber"]'); await page.waitForTimeout(900);
await info('Uber · o dia', 'uber.hoje', 'Uber: o dia', /Novo registro/);
await info('Uber · histórico', 'uber.historico', 'Histórico', /últimas 8 semanas/);
await page.goBack(); await page.waitForTimeout(900);

await page.click('#telaInicio [data-modulo="doces"]'); await page.waitForTimeout(900);
await info('Doces · Resumo', 'doces.resumo', 'Doces: o mês', /Lucro da operação/);
await page.click('#telaInicio .abas-modulo button:has-text("Prestação")'); await page.waitForTimeout(700);
await info('Doces · Prestação', 'doces.prestacao', 'Prestação de contas', /estimativa do acerto/);
await page.click('#telaInicio .abas-modulo button:has-text("Entregas")'); await page.waitForTimeout(700);
await info('Doces · Entregas', 'doces.entregas', 'Entregas', /Estimativa de venda/);
await page.click('#telaInicio .abas-modulo button:has-text("Produtos")'); await page.waitForTimeout(700);
await info('Doces · Produtos', 'doces.produtos', 'Produtos', /seu lucro por unidade/);
await page.click('#telaInicio .sub-produtos button:has-text("Fornecedor")'); await page.waitForTimeout(700);
await info('Doces · Fornecedor', 'doces.fornecedor', 'Fornecedor', /Seu estoque/);
await page.goBack(); await page.waitForTimeout(900);

// ---- Serviços e Vendas: previsto, cobrança e ficha ----
await page.click('#telaInicio [data-modulo="servicos"]'); await page.waitForTimeout(900);
await page.click('#telaInicio .abas-modulo button:has-text("Clientes")'); await page.waitForTimeout(800);
await page.click('#telaInicio .previsto-mes'); await page.waitForTimeout(1000);
await info('Previsto para o mês', 'clientes.previsto', 'Previsto para o mês', /adiada também não/);
await fecharFolhas();

await page.click('#telaInicio .linha-alvo:has-text("Cliente Exemplo")'); await page.waitForTimeout(1000);
const titCob = limpo(await page.textContent('#folhaTitulo'));
conferir((++n) + '. o cliente atrasado abre a Cobrança', titCob === 'Cobrança de Cliente Exemplo', titCob);
await info('Cobrança', 'clientes.cobranca', 'Cobrança', /mensagem no WhatsApp/);
// A soma das linhas bate com o total em atraso.
const total = reais(await page.textContent('#folha .valorao'));
const linhas = await page.$$eval('#folha .parcela-linha.vencida', ns => ns.map(x => [x.querySelector('.q').textContent, x.querySelector('.v').textContent]));
const soma = linhas.reduce((s, l) => s + reais(l[1]), 0);
console.log('em atraso:', total, '· linhas:', JSON.stringify(linhas));
conferir((++n) + '. a soma das parcelas vencidas bate com o "Em atraso"', linhas.length === 2 && Math.abs(soma - total) < 0.005, soma.toFixed(2) + ' x ' + total.toFixed(2));
conferir((++n) + '. a parcela paga em parte diz os juros e o que já entrou',
  /Parcela 5\/6 · venceu em 15\/11\/2026 · Reforma Exemplo · com R\$ [\d.,]+ de juros · R\$ 400,00 já recebido/.test(limpo(linhas[0] && linhas[0][0])), linhas[0] && limpo(linhas[0][0]));
await page.locator('#folha .cartao').first().screenshot({ path: dir + '/z237-cobranca-topo.png' });
const msg = await page.evaluate(() => { let t = ''; const w = window.open; window.open = (u) => { t = decodeURIComponent(String(u).split('text=')[1] || ''); return null; }; const b = document.querySelector('#folha .btn-whats'); if (b) b.click(); window.open = w; return t; });
const totalMsg = (msg.match(/Total em aberto: (R\$\s?[\d.,]+)/) || [])[1] || '';
conferir((++n) + '. o total da mensagem do WhatsApp é o mesmo da tela', reais(totalMsg) === total, totalMsg + ' · ' + msg.split('\n').slice(0, 6).join(' / '));
for (let i = 0; i < 3 && (await page.locator('#dialogoFundo:not([hidden])').count()); i++) { await page.click('#dialogoAcoes button >> nth=-1').catch(() => {}); await page.waitForTimeout(500); }

await page.click('#folha button:has-text("Abrir a ficha do cliente")'); await page.waitForTimeout(1200);
await info('Ficha do cliente', 'clientes.ficha', 'Resumo do cliente', /Parcela adiada não conta como atraso/);
const abaP = page.locator('#folha .aba-cliente button:has-text("Parcelas"), #folha button.aba-cliente:has-text("Parcelas")');
if (await abaP.count()) { await abaP.first().click(); await page.waitForTimeout(900); }
await info('Ficha · Parcelas', 'clientes.parcelas', 'Parcelas', /cinza ↷ foi adiada/);
const cabe = await page.$$eval('#folha .cabeca-grupo-parcelas', ns => ns.map(x => x.scrollWidth <= x.clientWidth + 1));
conferir((++n) + '. a linha "x de 6 paga(s)" com o "i" cabe sem cortar', cabe.length === 1 && cabe[0], JSON.stringify(cabe));
await page.locator('#folha .cabeca-grupo-parcelas').screenshot({ path: dir + '/z237-cabeca-parcelas.png' }).catch(() => {});

conferir((++n) + '. nenhum erro na página', erros.length === 0, erros.join(' | '));
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
