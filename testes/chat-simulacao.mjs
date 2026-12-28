// Simulação do chat do Finanz (pedido de 28/12/2026): sobe o app com dados
// fictícios de uma pessoa comum (contas, cartão, gastos, clientes, metas,
// orçamento e investimento) e roda centenas de jeitos de perguntar a mesma
// coisa. Cada frase passa pelo mesmo cérebro do chat (responderConversa) e a
// resposta final é conferida. Usado por testes/simular-chat.mjs (relatório)
// e pelo teste t244 (regressão).
//
// Dados fictícios: hoje é 27/12/2026.
import { ENDERECO } from './comum.mjs';

export const HOJE = new Date(2026, 11, 27, 9, 0, 0);

export function dadosFicticios() {
  const m = 'sim';
  const nu = m + 'nu', ca = m + 'ca', it = m + 'it', c6 = m + 'c6';
  const cli = m + 'cl', cli2 = m + 'cl2', sv = m + 'sv', sv2 = m + 'sv2';
  const L = (id, tipo, valor, descricao, categoria, subcategoria, data, contaId) =>
    ({ id: m + id, tipo, valor, descricao, categoria, subcategoria, data, contaId });
  const parcelas = [];
  for (let i = 0; i < 4; i++) parcelas.push({ id: m + 'p' + i, clienteId: cli, servicoId: sv, numero: i + 1, total: 4, valor: 50000,
    vencimento: i < 3 ? '2026-' + String(10 + i).padStart(2, '0') + '-10' : '2027-01-10', minimo: 0, jurosAtraso: 0, quitadaEm: '', pagamentoId: '' });
  for (let i = 0; i < 2; i++) parcelas.push({ id: m + 'q' + i, clienteId: cli2, servicoId: sv2, numero: i + 1, total: 2, valor: 30000,
    vencimento: i === 0 ? '2026-12-30' : '2027-01-30', minimo: 0, jurosAtraso: 0, quitadaEm: '', pagamentoId: '' });
  return {
    contas: [
      { id: nu, nome: 'Nubank', tipo: 'Conta corrente', saldoInicial: 100000 },
      { id: ca, nome: 'Carteira', tipo: 'Dinheiro físico', saldoInicial: 20000 },
      { id: it, nome: 'Inter', tipo: 'Conta corrente', saldoInicial: 50000 },
      { id: c6, nome: 'Cartão C6', tipo: 'Cartão de crédito', saldoInicial: 0, fechamento: 5, vencimento: 12 }
    ],
    lancamentos: [
      L('a', 'saida', 30000, 'Supermercado Exemplo', 'Alimentação', 'Mercado', '2026-12-03', nu),
      L('b', 'saida', 15000, 'Posto Exemplo', 'Transporte', 'Combustível', '2026-12-10', nu),
      L('c', 'saida', 8000, 'Restaurante Exemplo', 'Alimentação', 'Restaurante', '2026-12-20', c6),
      L('d', 'saida', 18000, 'Conta de luz', 'Moradia', 'Luz', '2026-12-05', nu),
      L('e', 'saida', 2500, 'Corrida de aplicativo', 'Transporte', 'Aplicativo', '2026-12-26', ca),
      L('f', 'entrada', 300000, 'Salário', 'Trabalho', 'Salário', '2026-12-05', nu),
      L('g', 'saida', 25000, 'Supermercado Exemplo', 'Alimentação', 'Mercado', '2026-11-10', nu),
      L('h', 'entrada', 300000, 'Salário', 'Trabalho', 'Salário', '2026-11-05', nu),
      L('i', 'saida', 4000, 'Padaria Exemplo', 'Alimentação', 'Padaria', '2026-12-27', ca)
    ],
    clientes: [
      { id: cli, nome: 'Cliente Exemplo', telefone: '(51) 90000-0000', endereco: '', obs: '', whatsapp: true },
      { id: cli2, nome: 'Maria Exemplo', telefone: '(51) 90000-0001', endereco: '', obs: '', whatsapp: true }
    ],
    servicos: [
      { id: sv, clienteId: cli, nome: 'Serviço Exemplo', tipo: 'Serviço', valor: 200000, data: '2026-09-20', obs: '', despesas: [] },
      { id: sv2, clienteId: cli2, nome: 'Venda Exemplo', tipo: 'Venda', valor: 60000, data: '2026-11-30', obs: '', despesas: [] }
    ],
    parcelas, pagamentos: [],
    metas: [
      { id: m + 'm1', nome: 'Reserva de emergência', alvo: 1000000, guardado: 250000, prazo: '' },
      { id: m + 'm2', nome: 'Viagem', alvo: 500000, guardado: 100000, prazo: '2027-07-01' }
    ],
    orcamentos: { geral: 400000, categorias: { 'Alimentação': 50000 } },
    // Uber do Empreendedor: dezembro faturou R$ 240, combustível R$ 60,
    // lavagem R$ 30, lucro R$ 150, 120 km. Ontem (26/12): lucro R$ 90.
    uberRegistros: [
      { id: m + 'u1', tipo: 'corrida', data: '2026-12-26', valor: 15000, km: 80 },
      { id: m + 'u2', tipo: 'corrida', data: '2026-12-27', valor: 9000, km: 40 },
      { id: m + 'u3', tipo: 'abastecimento', data: '2026-12-26', valor: 6000, litros: 10 },
      { id: m + 'u4', tipo: 'despesa', data: '2026-12-20', valor: 3000, categoria: 'Lavagem', descricao: 'Lavagem' }
    ],
    ativos: [{ id: m + 'at', nome: 'Tesouro Selic', classe: 'Renda fixa', aplicado: 500000, historico: [{ data: '2026-12-01', valor: 520000 }] }]
  };
}

// Cria a conta de teste e restaura os dados fictícios.
export async function abrirComDados(browser, rotulo, escala = 1, ajustar) {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: escala, hasTouch: true })).newPage();
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.clock.setFixedTime(HOJE);
  await page.goto(ENDERECO, { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1600);
  await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
  const c = page.locator('.ent-campo input');
  await c.nth(0).fill('Fulana'); await c.nth(1).fill((rotulo || 'sim') + '-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
  const dados = dadosFicticios();
  // Um teste pode juntar mais coisas fictícias aos dados (t245: vendedora, estoque…).
  if (ajustar) ajustar(dados);
  await page.evaluate((d) => new Promise(res => {
    const f = new File([JSON.stringify({ app: 'finanz', dados: d })], 'b.json', { type: 'application/json' });
    const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
    inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
  }), dados);
  await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
  // Sem regras ensinadas do servidor: o que vale é o que o app sabe sozinho.
  await page.route('**/rest/v1/conversa_regras*', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/rest/v1/conversa_nao_entendidas*', rt => rt.fulfill({ status: 201, body: '' }));
  await page.route('**/rest/v1/conversa_punicoes*', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  return { page, erros };
}

const limpo = (t) => String(t || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();

// Responde as perguntas do meio (conta, categoria, tipo) até chegar na
// resposta final; depois cancela o que ficou pendente.
export async function perguntar(page, frase, opcoes = {}) {
  await page.evaluate(() => window.finanzZerarConversa());
  const passos = [];
  let r = await page.evaluate((f) => window.finanzResponderApp(f), frase);
  passos.push(r.texto);
  for (let i = 0; i < 4; i++) {
    const t = r.texto;
    let resp = null;
    if (/^Foi um gasto ou um recebimento\?/.test(t)) resp = opcoes.tipo === 'entrada' ? 'recebimento' : 'gasto';
    else if (/^(Saiu de qual conta\?|Entrou em qual conta\?|Em qual categoria\?|De qual conta|Para qual conta)/.test(t)) resp = '1';
    if (!resp) break;
    r = await page.evaluate((f) => window.finanzResponderApp(f), resp);
    passos.push(r.texto);
  }
  await page.evaluate(() => window.finanzZerarConversa());
  return { final: limpo(r.texto), passos: passos.map(limpo) };
}

export async function rodar(page, grupos, aoFalhar) {
  const resultado = [];
  for (const g of grupos) {
    const linha = { grupo: g.grupo, ok: 0, total: g.frases.length, falhas: [] };
    for (const item of g.frases) {
      const frase = typeof item === 'string' ? item : item.f;
      const espera = (typeof item === 'object' && item.espera) || g.espera;
      const valor = typeof item === 'object' ? item.valor : null;
      const { final, passos } = await perguntar(page, frase, { tipo: g.tipo });
      if (passos.some(x => /^Em qual categoria\?/.test(x))) (linha.semCategoria = linha.semCategoria || []).push(frase);
      let ok = espera.test(final) && !(g.nao && g.nao.test(final));
      if (ok && valor) ok = final.indexOf(valor) >= 0;
      if (ok) linha.ok++;
      else { linha.falhas.push({ frase, final }); if (aoFalhar) aoFalhar(g.grupo, frase, final); }
    }
    resultado.push(linha);
  }
  return resultado;
}
