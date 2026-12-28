// Chat mais esperto (pedido de 27/12/2026): "o cliente já pagou todas" dá
// baixa nas parcelas sem perguntar valor (com confirmação e desfazer), e
// toda resposta tem "↻ Reavaliar", que manda frase e resposta (sem nomes
// nem números) para a Claude revisar; a regra revisada vale antes da
// resposta pronta. Os atalhos somem enquanto o chat processa. Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
import path from 'path';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch: true })).newPage();
// O chat mostra o anel por meio segundo antes de cada resposta.
const semAnel = () => page.waitForFunction(() => !document.querySelector('#folha .cv-pensando'), null, { timeout: 4000 }).catch(() => {});
const erros = [];
page.on('pageerror', e => { erros.push(e.message); console.log('PAGEERROR:', e.message); });
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 11, 27, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Fulana'); await c.nth(1).fill('t241-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const nu = m + 'nu', ca = m + 'ca', c6 = m + 'c6', cli = m + 'cl', sv = m + 'sv';
  const parcelas = [];
  for (let i = 0; i < 4; i++) parcelas.push({ id: m + 'p' + i, clienteId: cli, servicoId: sv, numero: i + 1, total: 4, valor: 50000, vencimento: i < 3 ? '2026-' + String(10 + i).padStart(2, '0') + '-10' : '2027-01-10', minimo: 0, jurosAtraso: 0, quitadaEm: '', pagamentoId: '' });
  const dados = {
    contas: [{ id: nu, nome: 'Nubank Exemplo', tipo: 'Conta corrente', saldoInicial: 100000 },
             { id: ca, nome: 'Carteira', tipo: 'Dinheiro físico', saldoInicial: 20000 },
             { id: c6, nome: 'Cartão C6', tipo: 'Cartão de crédito', saldoInicial: 0, fechamento: 5, vencimento: 12 }],
    lancamentos: [{ id: m + 'a', tipo: 'saida', valor: 30000, descricao: 'Supermercado Exemplo', categoria: 'Alimentação', subcategoria: 'Mercado', data: '2026-12-03', contaId: nu }],
    clientes: [{ id: cli, nome: 'Cliente Exemplo', telefone: '(51) 90000-0000', endereco: '', obs: '', whatsapp: true }],
    servicos: [{ id: sv, clienteId: cli, nome: 'Serviço Exemplo', tipo: 'Serviço', valor: 200000, data: '2026-09-20', obs: '', despesas: [] }],
    parcelas, pagamentos: [] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);



const regras = [];
await page.route('**/rest/v1/conversa_regras*', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(regras) }));
await page.route('**/rest/v1/conversa_punicoes*', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
const enviados = [];
page.on('request', rq => { if (rq.method() === 'POST' && /\/rest\/v1\/conversa_nao_entendidas/.test(rq.url())) enviados.push(rq.postData() || ''); });

await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(800);
const proNoMais = await page.locator('#telaMais .pp-entrada').count();
await page.click('#telaMais .botao-conversa'); await page.waitForTimeout(900);
conferir('0. PRO oculto para conta comum: nem no Mais nem a coroa no chat', proNoMais === 0 && await page.locator('#folha .cv-pro').count() === 0);
const ultima = async () => limpo(await page.locator('#folha .conversa-finanz:not(.conversa-aprendendo)').last().textContent());
const opcoes = async () => (await page.$$eval('#folha .conversa-opcao', ns => ns.map(n => n.textContent.trim())));
const dizer = async (t) => { await page.fill('#folha .conversa-campo', t); await page.click('#folha .conversa-enviar'); await semAnel(); await page.waitForTimeout(500); };

conferir('1. abre com a saudação e os 4 atalhos', /Olá, Fulana!/.test(await ultima()) && (await opcoes()).length === 4, (await opcoes()).join('|'));
await page.fill('#folha .conversa-campo', 'saldo'); await page.click('#folha .conversa-enviar'); await page.waitForTimeout(150);
const comAnel = await page.locator('#folha .cv-pensando .cv-anel').count();
await semAnel(); await page.waitForTimeout(200);
conferir('1b. o anel aparece antes da resposta e some com ela', comAnel === 1 && await page.locator('#folha .cv-pensando').count() === 0 && /saldo|R\$/i.test(await ultima()), comAnel);
await dizer('Atualiza pra mim que o cliente exemplo ja pagou todas');
let u = await ultima();
conferir('2. "pagou todas" não pergunta valor: mostra atraso e a vencer', /R\$ 1\.500,00 em atraso \(3 parcelas\)/.test(u) && /R\$ 500,00 a vencer/.test(u) && !/Qual foi o valor/.test(u), u);
const nSel = await page.locator('#folha .cv-sel-linha').count();
const selTxt = limpo(await page.textContent('#folha .cv-sel'));
// "Pagou todas": já vêm todas marcadas (28/12/2026); a pessoa desmarca a que não foi paga.
conferir('2b. lista com todas as parcelas e o valor de cada uma; "todas" já vem com todas marcadas', nSel === 4 && /R\$ 500,00 · atrasada/.test(selTxt) &&
  (await page.$$eval('#folha .cv-sel-linha input', ns => ns.filter(n => n.checked).length)) === 4 && /Confirmar 4 parcelas · R\$ 2\.000,00/.test(selTxt), selTxt.slice(0, 200));
await page.screenshot({ path: dir + '/t241-lista.png' });
const ops2 = await opcoes();
conferir('3. a escolha é na lista: sem os botões cortados embaixo', !ops2.some(o => /Só as atrasadas|Tudo, até as a vencer/.test(o)), ops2.join('|'));
await page.locator('#folha .cv-sel-linha input').nth(3).uncheck(); await page.waitForTimeout(150);
await page.click('#folha .cv-sel-confirmar'); await semAnel(); await page.waitForTimeout(500);
u = await ultima();
conferir('4. confirma 1.500 com as 3 parcelas pagas e o que falta', /Registrar pagamento de R\$ 1\.500,00 de Cliente Exemplo, hoje/.test(u) && (u.match(/→ paga/g) || []).length === 3 && /ainda faltam R\$ 500,00/.test(u), u);
await page.screenshot({ path: dir + '/t241-pagou.png' });
await page.click('#folha .conversa-opcao:has-text("Sim")'); await semAnel(); await page.waitForTimeout(600);
u = await ultima();
conferir('5. registrado: 3 parcelas pagas', /Pronto! ✅ Pagamento de R\$ 1\.500,00/.test(u) && /3 parcelas marcadas como pagas/.test(u), u);
await dizer('quem me deve');
conferir('6. ninguém mais em atraso', /Ninguém está em atraso/.test(await ultima()), await ultima());
await dizer('desfazer');
conferir('7. desfazer volta as parcelas', /Desfeito: o pagamento de Cliente Exemplo/.test(await ultima()), await ultima());
await dizer('quem me deve');
conferir('8. o atraso voltou', /1 cliente em atraso, somando R\$ 1\.500,00/.test(await ultima()), await ultima());
await dizer('cliente exemplo pagou todas');
// Marca só a 1ª e a 4ª parcela (a 4ª ainda a vencer) e confirma.
const caixas = page.locator('#folha .cv-sel-linha input');
await caixas.nth(1).uncheck(); await caixas.nth(2).uncheck(); await caixas.nth(3).check(); await page.waitForTimeout(200);
conferir('8c. o botão soma o que foi marcado', /Confirmar 2 parcelas · R\$ 1\.000,00/.test(limpo(await page.textContent('#folha .cv-sel-confirmar'))));
await page.click('#folha .cv-sel-confirmar'); await semAnel(); await page.waitForTimeout(500);
u = await ultima();
conferir('8d. confirma exatamente as parcelas marcadas', /Registrar pagamento de R\$ 1\.000,00/.test(u) && /Parcela 1 de 4/.test(u) && /Parcela 4 de 4/.test(u) && !/Parcela 2 de 4/.test(u) && /ainda faltam R\$ 1\.000,00/.test(u), u);
await dizer('não');
await dizer('cliente exemplo me deve quanto no total?');
u = await ultima();
conferir('8b. "fulano me deve quanto no total?": total, atraso e a vencer', /Cliente Exemplo te deve R\$ 2\.000,00 no total \(4 parcelas\)/.test(u) && /Em atraso: R\$ 1\.500,00/.test(u) && /A vencer: R\$ 500,00/.test(u), u);
await dizer('o exemplo me pagou 200');
u = await ultima();
conferir('9. com valor: entra na parcela mais antiga', /Registrar pagamento de R\$ 200,00/.test(u) && /entra R\$ 200,00, fica faltando R\$ 300,00/.test(u), u);
await dizer('não');
conferir('10. "não" cancela', /não registrei nada/.test(await ultima()), await ultima());
await dizer('cliente exemplo pagou tudo inclusive as a vencer');
u = await ultima();
conferir('11. "inclusive as a vencer" vai direto para os 2.000', /Registrar pagamento de R\$ 2\.000,00/.test(u) && /Com isso fica tudo pago/.test(u), u);
await dizer('sim');
conferir('12. tudo pago', /Não deve mais nada/.test(await ultima()), await ultima());
await dizer('cliente exemplo pagou todas');
conferir('13. sem parcela em aberto: avisa', /não tem parcela em aberto/.test(await ultima()), await ultima());

// Reavaliar
await dizer('saldo');
const nReav = await page.locator('#folha .cv-reavaliar').count();
conferir('14. as respostas têm "Algo errado? Conte-me"', nReav >= 5 && /Algo errado\? Conte-me/.test(await page.locator('#folha .cv-reavaliar').last().textContent()), nReav);
const antes = enviados.length;
await page.locator('#folha .cv-reavaliar').last().click(); await page.waitForTimeout(300);
await page.locator('#folha .cv-conta-campo').last().fill('o Cliente Exemplo tem 2 contas, quero o total');
await page.locator('#folha .cv-conta-enviar').last().click(); await semAnel(); await page.waitForTimeout(700);
const envExp = enviados.slice(antes).join(' ');
conferir('14b. a explicação vai junto, sem o nome do cliente nem números', /O que a pessoa disse que está errado/.test(envExp) && /\[cliente\]/.test(envExp) && !/Cliente Exemplo/.test(envExp), envExp.slice(0, 300));
const env = enviados.slice(antes).join(' ');
conferir('15. manda frase e resposta, sem números', /REAVALIAR/.test(env) && /saldo/.test(env) && !/[1-9]/.test(env.replace(/"user_id":"[^"]*"/, '')), env.slice(0, 200));
conferir('16. "Vou revisar" e a bolha de aprendendo', /Vou revisar essa resposta/.test(await ultima()) && await page.locator('#folha .conversa-aprendendo').count() === 1);
conferir('17. atalhos somem enquanto processa', await page.locator('#folha .conversa-rapidos').count() === 0);
await page.screenshot({ path: dir + '/t241-reavaliando.png' });
regras.push({ palavras: 'saldo', intencao: 'texto', resposta: 'Resposta revisada de teste.', categoria: '', subcategoria: '', canal: 'todos', antes: true, atualizado_em: '2026-12-27T12:00:30Z', criado_em: '2026-12-27T12:00:30Z' });
await page.waitForTimeout(9500);
u = await ultima();
conferir('18. chega "Revisei!" com a resposta nova', /Revisei! 🧠/.test(u) && /Resposta revisada de teste/.test(u), u);
conferir('19. atalhos voltam', (await opcoes()).length === 4, (await opcoes()).join('|'));
await dizer('saldo');
conferir('20. a regra revisada vale antes da resposta pronta', /Resposta revisada de teste/.test(await ultima()) && !/Saldo de hoje/.test(await ultima()), await ultima());
await page.screenshot({ path: dir + '/t241-fim.png' });

conferir('21. sem erro na página', !erros.length, erros.join(' | '));
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
