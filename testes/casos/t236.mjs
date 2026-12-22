// Revisão geral de 22/12/2026 (pedido do Vitor: "se na aba de cartão de
// crédito ou qualquer outra conta precisar botão de acrescentar despesas ou
// receitas... acrescente"):
//  - a conta ganha "Lançar nesta conta": + Receita, + Despesa e Transferir,
//    já com ela escolhida, voltando para ela depois de salvar;
//  - o cartão ganha "+ Estorno ou crédito", que abate a fatura;
//  - a fatura em aberto ganha "Pagar fatura", com o valor inteiro.
// Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch: true })).newPage();
const erros = [];
page.on('pageerror', e => { erros.push(e.message); console.log('PAGEERROR:', e.message); });
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const valor = async (v) => { await page.locator('#folha .valor-grande').first().evaluate((n, v) => { n.value = v; n.dispatchEvent(new Event('input', { bubbles: true })); }, v); await page.waitForTimeout(200); };

await page.clock.setFixedTime(new Date(2026, 11, 22, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Fulana'); await c.nth(1).fill('t236-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const banco = m + 'bc', poup = m + 'pp', cart = m + 'ct';
  const L = (id, conta, tipo, valor, descricao, data, cat) => ({ id: m + id, tipo, valor, descricao, categoria: cat || 'Outros', data, contaId: conta });
  const dados = {
    contas: [{ id: banco, nome: 'Banco Exemplo', tipo: 'Conta corrente', saldoInicial: 100000 },
             { id: poup, nome: 'Poupança Exemplo', tipo: 'Poupança', saldoInicial: 0 },
             { id: cart, nome: 'Cartão Exemplo', tipo: 'Cartão de crédito', saldoInicial: 0, fechamento: 5, vencimento: 12, limite: 500000 }],
    lancamentos: [L('a', banco, 'entrada', 300000, 'SALARIO EXEMPLO', '2026-12-05', 'Trabalho'),
                  L('b', cart, 'saida', 80000, 'LOJA EXEMPLO', '2026-11-20', 'Compras'),
                  L('c', cart, 'saida', 20000, 'MERCADO EXEMPLO', '2026-11-28', 'Alimentação')] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(1000);

// ================= a conta =================
await page.click('#telaInicio .linha-alvo:has-text("Banco Exemplo")'); await page.waitForTimeout(1400);
const saldo = async () => limpo(await page.textContent('#folha .saldo-editavel').catch(() => ''));
conferir('1. a conta mostra o saldo de R$ 4.000,00', /R\$ 4\.000,00/.test(await saldo()), await saldo());
const botoes = await page.$$eval('#folha .cartao-lancar-conta .btn', ns => ns.map(n => n.textContent.trim()));
conferir('2. "Lançar nesta conta" tem + Receita, + Despesa e Transferir', botoes.join('|') === '+ Receita|+ Despesa|Transferir', botoes.join(' | '));
conferir('3. com o seu "i"', (await page.locator('#folha .cartao-lancar-conta [data-dica="conta.lancar"]').count()) === 1);
const larg = await page.$$eval('#folha .cartao-lancar-conta .btn', ns => ns.map(n => n.scrollWidth <= n.clientWidth + 1));
conferir('4. os três botões cabem sem cortar o texto', larg.every(Boolean), JSON.stringify(larg));
await page.locator('#folha .cartao-lancar-conta').screenshot({ path: dir + '/z236-lancar-conta.png' });

// + Despesa: já vem com esta conta; salvando, volta para o extrato.
await page.click('#folha .btn-despesa-conta'); await page.waitForTimeout(900);
let titulo = limpo(await page.textContent('#folhaTitulo'));
const contaEscolhida = limpo(await page.textContent('#folha .forma').catch(() => ''));
conferir('5. "+ Despesa" abre a despesa já nesta conta', titulo === 'Nova despesa' && /Banco Exemplo/.test(contaEscolhida), titulo);
await valor('150,00');
await page.fill('#folha .forma input[placeholder^="Ex.: Abastecimento"]', 'FARMACIA EXEMPLO');
await page.click('#folha .acoes .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1600);
titulo = limpo(await page.textContent('#folhaTitulo').catch(() => ''));
conferir('6. salvando, volta para o extrato da conta com o saldo novo', titulo === 'Banco Exemplo' && /R\$ 3\.850,00/.test(await saldo()), titulo + ' · ' + (await saldo()));
conferir('7. e a despesa aparece nos movimentos', /FARMACIA EXEMPLO/.test(limpo(await page.textContent('#folha'))));

// + Receita
await page.click('#folha .btn-receita-conta'); await page.waitForTimeout(900);
titulo = limpo(await page.textContent('#folhaTitulo'));
conferir('8. "+ Receita" abre a receita', titulo === 'Nova receita', titulo);
await valor('50,00');
await page.click('#folha .acoes .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1600);
conferir('9. volta com o saldo em R$ 3.900,00', limpo(await page.textContent('#folhaTitulo').catch(() => '')) === 'Banco Exemplo' && /R\$ 3\.900,00/.test(await saldo()), await saldo());

// Transferir: daqui para a poupança.
await page.click('#folha .btn-transferir-conta'); await page.waitForTimeout(900);
titulo = limpo(await page.textContent('#folhaTitulo'));
const formaT = limpo(await page.textContent('#folha .forma').catch(() => ''));
conferir('10. "Transferir" sai desta conta', titulo === 'Nova transferência' && /De qual conta\s*Banco Exemplo/.test(formaT), formaT.slice(0, 200));
await valor('400,00');
await page.click('#folha .acoes .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1600);
conferir('11. volta com R$ 3.500,00', /R\$ 3\.500,00/.test(await saldo()), await saldo());

// Desistir também volta para a conta.
await page.click('#folha .btn-despesa-conta'); await page.waitForTimeout(900);
await page.goBack(); await page.waitForTimeout(1000);
conferir('12. voltar sem salvar reabre a conta', limpo(await page.textContent('#folhaTitulo').catch(() => '')) === 'Banco Exemplo');
for (let i = 0; i < 4 && (await page.locator('#cortina.aberta').count()); i++) { await page.goBack().catch(() => {}); await page.waitForTimeout(600); }

// ================= o cartão =================
await page.click('#telaInicio .linha-alvo:has-text("Cartão Exemplo")'); await page.waitForTimeout(1500);
const painel = async () => limpo(await page.textContent('#folha .painel-fatura').catch(() => ''));
let p = await painel();
conferir('13. a fatura de dezembro deve R$ 1.000,00', /Valor a pagar\s*R\$ 1\.000,00/.test(p), p.slice(0, 160));
conferir('14. o cartão tem "+ Estorno ou crédito"', (await page.locator('#folha .btn-credito-cartao').count()) === 1);
await page.click('#folha .btn-credito-cartao'); await page.waitForTimeout(900);
titulo = limpo(await page.textContent('#folhaTitulo'));
const formaC = limpo(await page.textContent('#folha .forma').catch(() => ''));
conferir('15. abre o crédito no cartão, com a fatura e a data do crédito', titulo === 'Estorno ou crédito no cartão' && /Data do crédito/.test(formaC) && /Entra como crédito nesta fatura/.test(formaC), titulo + ' · ' + formaC.slice(0, 220));
await page.screenshot({ path: dir + '/z236-credito-form.png' });
// A fatura de dezembro (a que está na tela).
await page.click('#folha .fatura-seta[aria-label="Fatura anterior"]'); await page.waitForTimeout(300);
const fat = limpo(await page.textContent('#folha .fatura-mes').catch(() => ''));
await valor('200,00');
await page.fill('#folha .forma input[placeholder="Ex.: Estorno da loja"]', 'ESTORNO LOJA EXEMPLO');
await page.click('#folha .acoes .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1600);
titulo = limpo(await page.textContent('#folhaTitulo').catch(() => ''));
p = await painel();
console.log('fatura do crédito:', fat, '· painel:', p.slice(0, 200));
conferir('16. salvando, volta para o cartão e a fatura de dezembro deve R$ 800,00', titulo === 'Cartão Exemplo' && /Valor a pagar\s*R\$ 800,00/.test(p), titulo + ' · ' + p.slice(0, 200));

// Pagar fatura: o valor inteiro já vem.
const dois = await page.$$eval('#folha .painel-fatura .botoes-fatura .btn', ns => ns.map(n => n.textContent.trim()));
conferir('17. a fatura em aberto oferece "Pagar fatura" e "Pagamento parcial"', dois.join('|') === 'Pagar fatura|Pagamento parcial', dois.join(' | '));
await page.locator('#folha .painel-fatura').screenshot({ path: dir + '/z236-fatura-botoes.png' });
await page.click('#folha .btn-pagar-fatura'); await page.waitForTimeout(900);
titulo = limpo(await page.textContent('#folhaTitulo'));
const resumo = limpo(await page.textContent('#folha .resumo-parcial').catch(() => ''));
const v1 = await page.locator('#folha .forma-parcial .valor-parcial').first().inputValue();
conferir('18. "Pagar fatura" abre com os R$ 800,00 preenchidos e nada faltando', titulo === 'Pagar fatura' && /R\$\s*800,00/.test(limpo(v1)) && /Ainda falta\s*R\$ 0,00/.test(resumo), titulo + ' · ' + limpo(v1) + ' · ' + resumo);
await page.click('#folha .forma-parcial .conta-parcial'); await page.waitForTimeout(500);
await page.click('#escolhaLista .escolha-item:has-text("Banco Exemplo")'); await page.waitForTimeout(500);
await page.click('#folha .btn-salvar-parcial'); await page.waitForTimeout(1800);
for (let i = 0; i < 3 && (await page.locator('#dialogoFundo:not([hidden])').count()); i++) { await page.click('#dialogoAcoes button >> nth=0').catch(() => {}); await page.waitForTimeout(800); }
p = await painel();
conferir('19. paga: a fatura de dezembro fica paga', /Paga|paga/.test(p) && !/Valor a pagar\s*R\$ 800,00/.test(p), p.slice(0, 220));
for (let i = 0; i < 4 && (await page.locator('#cortina.aberta').count()); i++) { await page.goBack().catch(() => {}); await page.waitForTimeout(600); }
await page.click('#telaInicio .linha-alvo:has-text("Banco Exemplo")'); await page.waitForTimeout(1400);
conferir('20. e o dinheiro saiu do Banco Exemplo: R$ 2.700,00', /R\$ 2\.700,00/.test(await saldo()), await saldo());

conferir('21. nenhum erro na página', erros.length === 0, erros.join(' | '));
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
