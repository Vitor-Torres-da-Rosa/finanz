// Funções do app pelo chat (pedido de 28/12/2026): "faça as funções serem
// possíveis pelo chat e as frases de pedido de cada função devem ter 50
// tipos de variações possíveis" — "então são no mínimo 9500 frases".
//
// 1. Cada função do catálogo do chat tem pelo menos 50 frases em
//    testes/chat-funcoes-frases.mjs, e todas juntas passam de 9.500.
// 2. Cada frase vai para o cérebro do chat (o mesmo de quem escreve) e tem
//    que chamar a função certa. Em modo de ensaio: nada é aberto nem salvo.
// 3. Pergunta de número continua recebendo o número, não uma tela.
// 4. Cada função roda de verdade (abre a tela, a folha ou faz a ação) sem
//    erro na página.
// Dados fictícios, com vendedora, produto, estoque, orçamento e parcela
// adiada a mais, para as funções que pedem um deles.
import { chromium, dir } from '../comum.mjs';
import { abrirComDados } from '../chat-simulacao.mjs';
import { frasesDasFuncoes, MINIMO } from '../chat-funcoes-frases.mjs';

function extras(d) {
  d.doceVendedores = [{ id: 'simv1', nome: 'Ana Exemplo', telefone: '51900000002', obs: '', ativo: true }];
  d.doceProdutos = [{ id: 'simdp1', nome: 'Brigadeiro', repasse: 150, preco: 300, custo: 80, ativo: true }];
  d.estoqueItens = [
    { id: 'simei1', tipo: 'ferramenta', nome: 'Furadeira', categoria: '', marca: '', unidade: 'un', minimo: 0, custo: 25000, dataCompra: '2026-06-01', vidaUtil: 500, situacao: 'ok', obs: '' },
    { id: 'simei2', tipo: 'consumivel', nome: 'Cimento', categoria: '', marca: '', unidade: 'kg', minimo: 10, custo: 300, dataCompra: '', vidaUtil: 0, situacao: 'ok', obs: '' }
  ];
  d.propostas = [{ id: 'simpr1', clienteId: 'simcl2', numero: 1, data: '2026-12-20', tipo: 'Serviço', titulo: 'Pintura Exemplo', validade: '2027-01-04',
    materiais: [{ nome: 'Tinta', valor: 20000 }], outros: [], maoDeObra: 30000, logistica: 0, desconto: 0, obs: '' }];
  // Uma parcela adiada do Cliente Exemplo: a de novembro passou para março.
  const p = d.parcelas.find((x) => x.id === 'simp1');
  p.quitadaEm = '2026-12-20'; p.adiadaEm = '2026-12-20';
  d.parcelas.push({ id: 'simp9', clienteId: 'simcl', servicoId: 'simsv', numero: 5, total: 5, valor: 50000, vencimento: '2027-03-10',
    minimo: 0, jurosAtraso: 0, quitadaEm: '', pagamentoId: '' });
}

const browser = await chromium.launch();
const { page, erros } = await abrirComDados(browser, 't245', 1, extras);
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };

// 1. As frases: todas as funções, 50 ou mais cada.
const doApp = await page.evaluate(() => window.finanzFuncoesDoApp());
const doCliente = doApp.filter((f) => !f.staff);
const lista = frasesDasFuncoes();
const porId = new Map(lista.map((x) => [x.id, x.frases]));
const semFrase = doCliente.filter((f) => !porId.has(f.id)).map((f) => f.id);
const inexistentes = lista.filter((x) => !doApp.some((f) => f.id === x.id)).map((x) => x.id);
const poucas = lista.filter((x) => x.frases.length < MINIMO).map((x) => x.id + ' (' + x.frases.length + ')');
const total = lista.reduce((s, x) => s + x.frases.length, 0);
conferir('1. toda função do app tem frases (' + doCliente.length + ' funções)', !semFrase.length && !inexistentes.length, semFrase.concat(inexistentes).join(', ') || undefined);
conferir('1b. pelo menos ' + MINIMO + ' frases por função', !poucas.length, poucas.join(', ') || undefined);
conferir('1c. ' + total + ' frases no total (mínimo 9.500)', total >= 9500);
const repetidas = new Map();
lista.forEach((x) => x.frases.forEach((f) => { const k = f.toLowerCase(); repetidas.set(k, (repetidas.get(k) || []).concat(x.id)); }));
const ambiguas = [...repetidas].filter(([, ids]) => new Set(ids).size > 1).map(([f, ids]) => '"' + f + '" → ' + ids.join('/'));
conferir('1d. nenhuma frase serve para duas funções', !ambiguas.length, ambiguas.slice(0, 5).join(' | ') || undefined);

// 2. Cada frase chama a função dela.
const erradas = [];
let certas = 0;
const tudo = [];
lista.forEach((x) => x.frases.forEach((f) => tudo.push({ id: x.id, f })));
for (let i = 0; i < tudo.length; i += 400) {
  const lote = tudo.slice(i, i + 400);
  const res = await page.evaluate((fs) => window.finanzEnsaioFuncoes(fs), lote.map((x) => x.f));
  res.forEach((r, k) => {
    if (r.funcao === lote[k].id) certas++;
    else erradas.push({ id: lote[k].id, frase: r.frase, veio: r.funcao || '—', texto: r.texto });
  });
}
const porFuncao = new Map();
erradas.forEach((e) => porFuncao.set(e.id, (porFuncao.get(e.id) || []).concat(e)));
for (const [id, es] of porFuncao) {
  console.log('  ' + id + ': ' + es.length + ' errada(s) · ' + es.slice(0, 4).map((e) => '"' + e.frase + '" → ' + e.veio + (e.veio === '—' ? ' (' + e.texto.slice(0, 60) + ')' : '')).join(' | '));
}
conferir('2. ' + certas + ' de ' + tudo.length + ' frases chamam a função certa', certas === tudo.length, erradas.length ? porFuncao.size + ' função(ões) com frase errada' : undefined);

// 3. Pergunta de número continua com o número (regra do Vitor).
const numeros = await page.evaluate(() => ['quanto a maria exemplo me deve', 'qual o saldo do nubank', 'quanto gastei esse mês', 'quanto falta na meta viagem',
  'qual a fatura do c6', 'quantos clientes atrasados eu tenho'].map((f) => { window.finanzZerarConversa(); const r = window.finanzResponderApp(f); return { f, texto: r.texto, funcao: r.funcao || '' }; }));
numeros.forEach((n) => conferir('3. "' + n.f + '" responde o número', /R\$ ?\d|\d+ cliente/.test(n.texto.replace(/\u00a0/g, " ")) && !n.funcao, n.texto.slice(0, 100) + (n.funcao ? ' · função ' + n.funcao : '')));

// 4. Cada função roda de verdade, sem erro na página.
const semErroAntes = erros.length;
const naoRodaram = [];
for (const f of doCliente) {
  if (/^(sair-da-conta|apagar-tudo|baixar-apk|restaurar-backup|trazer-outra-conta|apagar-conversa|sair-do-chat)$/.test(f.id)) continue;
  const antes = erros.length;
  const r = await page.evaluate((id) => {
    try { return window.finanzRodarFuncao(id, (porque => porque)('')); } catch (e) { return { erro: String(e && e.message || e) }; }
  }, f.id);
  await page.waitForTimeout(f.gesto ? 150 : 900);
  // Fecha o que abriu: folha, diálogo e volta para o início.
  await page.evaluate(() => {
    try { document.querySelectorAll('#dialogoAcoes button').forEach((b) => { if (/^(Cancelar|Agora não|Fechar|Não)$/.test(b.textContent.trim())) b.click(); }); } catch (e) { /* segue */ }
    try { if (window.finanzFecharTudo) window.finanzFecharTudo(); } catch (e) { /* segue */ }
  });
  await page.keyboard.press('Escape').catch(() => {});
  await page.waitForTimeout(250);
  if (r.erro || erros.length > antes) naoRodaram.push(f.id + ': ' + (r.erro || erros.slice(antes).join(' / ')));
}
conferir('4. as funções rodam sem erro na página', !naoRodaram.length && erros.length === semErroAntes, naoRodaram.slice(0, 6).join(' | ') || undefined);
await page.screenshot({ path: dir + '/t245-fim.png' });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
