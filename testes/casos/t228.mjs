// Pedido do Vitor em 12/12/2026: pagamento parcial de fatura. A fatura do
// cartão foi paga parte pela Carteira e parte pelo extrato do mesmo banco;
// o app soma as formas, diz quanto falta, procura o que falta no extrato do
// banco do cartão (valor exato) e pergunta antes de usar. Sem fechar o
// valor, a fatura continua pendente devendo só o resto. Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, hasTouch: true })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 11, 12, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Fulana'); await c.nth(1).fill('t228-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

const ids = await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const cart = m + 'cart', c6 = m + 'c6', inter = m + 'in', cart2 = m + 'cart2', carteira = m + 'cw';
  const L = (id, conta, tipo, valor, descricao, data, cat) => ({ id: m + id, tipo, valor, descricao, categoria: cat || 'Outros', data, contaId: conta });
  const dados = {
    contas: [{ id: carteira, nome: 'Carteira', tipo: 'Dinheiro físico', saldoInicial: 300000 },
             { id: c6, nome: 'C6 Conta', tipo: 'Conta corrente', saldoInicial: 500000, banco: 'c6' },
             { id: inter, nome: 'Inter Conta', tipo: 'Conta corrente', saldoInicial: 500000, banco: 'inter' },
             { id: cart, nome: 'Cartão C6', tipo: 'Cartão de crédito', saldoInicial: 0, fechamento: 3, vencimento: 10, limite: 1000000, banco: 'c6' },
             { id: cart2, nome: 'Cartão Inter', tipo: 'Cartão de crédito', saldoInicial: 0, fechamento: 28, vencimento: 7, limite: 1000000, banco: 'inter' }],
    lancamentos: [
      L('a', cart, 'saida', 200000, 'LOJA EXEMPLO', '2026-11-20', 'Compras'),
      L('b', cart, 'saida', 40236, 'MERCADO EXEMPLO', '2026-11-25', 'Alimentação'),
      // O resto saiu do extrato do C6, mas com um valor que não é o da fatura.
      L('c', c6, 'saida', 140236, 'PIX ENVIADO FULANA DE TAL', '2026-12-10', 'Outros'),
      // Mesmo valor, banco errado: não serve para o cartão do C6.
      L('d', inter, 'saida', 140236, 'PIX ENVIADO CLIENTE EXEMPLO', '2026-12-09', 'Outros'),
      L('e', cart2, 'saida', 50000, 'POSTO EXEMPLO', '2026-11-10', 'Transporte')] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res({ m, cart, c6, inter, carteira }), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(1000);
await page.click('#telaInicio .linha-alvo:has-text("Cartão C6")'); await page.waitForTimeout(1500);

const painel = async () => limpo(await page.textContent('#folha .painel-fatura').catch(() => ''));
let p = await painel();
conferir('1. a fatura de dezembro venceu sem pagamento: R$ 2.402,36 e o botão de pagamento parcial', /Fatura vencida/.test(p) && /Valor a pagar\s*R\$ 2\.402,36/.test(p) &&
  (await page.locator('#folha .btn-parcial').count()) === 1, p.slice(0, 200));

await page.click('#folha .btn-parcial'); await page.waitForTimeout(900);
const titulo = limpo(await page.textContent('#folhaTitulo'));
const resumo = async () => limpo(await page.textContent('#folha .resumo-parcial').catch(() => ''));
conferir('2. abre o pagamento parcial com o valor da fatura e o que falta', titulo === 'Pagamento parcial' && /Valor da fatura\s*R\$ 2\.402,36/.test(await resumo()) &&
  /Ainda falta\s*R\$ 2\.402,36/.test(await resumo()), titulo + ' · ' + (await resumo()));
conferir('2b. o "i" do pagamento parcial está no topo', (await page.locator('#folha .cartao-parcial .botao-info, #folha .cartao-parcial [aria-label*="Para que serve"], #folha .cartao-parcial .info-botao').count()) >= 1 ||
  (await page.locator('#folha .cartao-parcial .cartao-topo-fim button').count()) >= 1);
// Forma 1: eu, da Carteira, R$ 1.000,00.
await page.click('#folha .forma-parcial .conta-parcial'); await page.waitForTimeout(500);
await page.click('#escolhaLista .escolha-item:has-text("Carteira")'); await page.waitForTimeout(500);
await page.locator('#folha .forma-parcial .valor-parcial').first().fill('1000,00'); await page.waitForTimeout(500);
conferir('3. com R$ 1.000,00 da Carteira, falta R$ 1.402,36', /Neste pagamento\s*− R\$ 1\.000,00/.test(await resumo()) && /Ainda falta\s*R\$ 1\.402,36/.test(await resumo()), await resumo());
const achei = limpo(await page.textContent('#folha .achei-parcial').catch(() => ''));
conferir('4. acha o resto no extrato do C6 (o do Inter não serve)', /Achei no extrato do C6 Conta/.test(achei) && /R\$ 1\.402,36 em 10\/12\/2026/.test(achei) && /FULANA DE TAL/.test(achei) && !/CLIENTE EXEMPLO/.test(achei), achei);
await page.locator('#folha').screenshot({ path: dir + '/z228-parcial-form.png' });
// "Não é": a sugestão some.
await page.click('#folha .btn-recusar-achado'); await page.waitForTimeout(400);
conferir('5. "Não é" tira a sugestão', (await page.locator('#folha .achei-parcial').count()) === 0);
// Forma 2: outra pessoa, R$ 400,00.
await page.click('#folha .btn-mais-forma'); await page.waitForTimeout(500);
await page.locator('#folha .forma-parcial').nth(1).locator('.segmentos button:has-text("Outra pessoa")').click(); await page.waitForTimeout(400);
await page.locator('#folha .forma-parcial').nth(1).locator('.nome-parcial').fill('Fulana de Tal');
await page.locator('#folha .forma-parcial').nth(1).locator('.valor-parcial').fill('400,00'); await page.waitForTimeout(400);
conferir('6. duas formas somam R$ 1.400,00 e falta R$ 1.002,36', /Neste pagamento\s*− R\$ 1\.400,00/.test(await resumo()) && /Ainda falta\s*R\$ 1\.002,36/.test(await resumo()), await resumo());
await page.click('#folha .btn-salvar-parcial'); await page.waitForTimeout(1500);
p = await painel();
conferir('7. salvo sem fechar: continua pendente, "Paga em parte", com cada parte numa linha e só o que falta',
  /Fatura vencida/.test(p) && !/sem pagamento/.test(p) && /Paga em parte/.test(p) && /Pago em 12\/12\/2026 · Carteira\s*− R\$ 1\.000,00/.test(p) &&
  /Pago por Fulana de Tal · 12\/12\/2026\s*− R\$ 400,00/.test(p) && /Ainda falta pagar\s*R\$ 1\.002,36/.test(p), p.slice(0, 320));
conferir('7b. não perguntou nada depois (nada de R$ 1.002,36 no extrato do C6)', !(await page.locator('#dialogoFundo.aberto, #dialogoFundo.aberta').count()));
const topoCartao = limpo(await page.textContent('#folha .valorao').catch(() => ''));
conferir('8. o topo do cartão mostra só o que falta', topoCartao === 'R$ 1.002,36', topoCartao);
await page.locator('#folha .cartao-faturas-mes').screenshot({ path: dir + '/z228-parcial-pendente.png' });

// Tira a parte da outra pessoa e paga o resto: R$ 1.402,36. Agora o app
// pergunta depois de salvar, porque a sugestão não foi recusada desta vez.
await page.click('#folha .parcela-linha.parte-paga:has-text("Fulana de Tal") .tirar-parte'); await page.waitForTimeout(500);
await page.click('#dialogoAcoes button:has-text("Tirar")'); await page.waitForTimeout(1200);
p = await painel();
conferir('9. o × tira a parte de outra pessoa: volta a faltar R$ 1.402,36', /Ainda falta pagar\s*R\$ 1\.402,36/.test(p) && !/Fulana de Tal/.test(p), p.slice(0, 260));
await page.click('#folha .btn-parcial'); await page.waitForTimeout(900);
conferir('10. reabrindo, já pago antes R$ 1.000,00', /Já pago antes\s*− R\$ 1\.000,00/.test(await resumo()) && /Ainda falta\s*R\$ 1\.402,36/.test(await resumo()), await resumo());
// Digitar o valor na conta do C6: o pagamento já está no extrato, usa ele.
await page.click('#folha .forma-parcial .conta-parcial'); await page.waitForTimeout(500);
await page.click('#escolhaLista .escolha-item:has-text("C6 Conta")'); await page.waitForTimeout(500);
await page.locator('#folha .forma-parcial .valor-parcial').first().fill('1402,36'); await page.waitForTimeout(500);
const hint = limpo(await page.textContent('#folha .forma-parcial .achei-parcial').catch(() => ''));
conferir('11. avisa que esse pagamento já está no extrato do C6', /já está no extrato: R\$ 1\.402,36 em 10\/12\/2026/.test(hint), hint);
await page.click('#folha .btn-usar-do-extrato'); await page.waitForTimeout(500);
conferir('12. a forma vira "Do extrato" e não falta mais nada', /Do extrato · C6 Conta/.test(limpo(await page.textContent('#folha .formas-parcial'))) && /Ainda falta\s*R\$ 0,00/.test(await resumo()), await resumo());
await page.click('#folha .btn-salvar-parcial'); await page.waitForTimeout(1500);
p = await painel();
conferir('13. fechou o valor: fatura paga, vinculada, valor a pagar zerado', /Fatura paga/.test(p) && /Vinculada ao extrato/.test(p) && /Pago em 10\/12\/2026 · C6 Conta\s*− R\$ 1\.402,36/.test(p) && /Valor a pagar\s*R\$ 0,00/.test(p), p.slice(0, 320));

// Tirar a parte do extrato só da fatura: o lançamento continua no C6.
await page.click('#folha .parcela-linha.parte-paga:has-text("C6 Conta") .tirar-parte'); await page.waitForTimeout(500);
await page.click('#escolhaLista .escolha-item:has-text("Tirar da fatura")'); await page.waitForTimeout(1200);
p = await painel();
conferir('14. "Tirar da fatura" solta a parte do extrato: volta a faltar R$ 1.402,36', /Fatura vencida/.test(p) && !/sem pagamento/.test(p) && /Ainda falta pagar\s*R\$ 1\.402,36/.test(p) && !/C6 Conta/.test(p), p.slice(0, 300));
// Apagar a parte da Carteira: não sobra nada pago.
await page.click('#folha .parcela-linha.parte-paga:has-text("Carteira") .tirar-parte'); await page.waitForTimeout(500);
await page.click('#escolhaLista .escolha-item:has-text("Apagar o lançamento")'); await page.waitForTimeout(1200);
p = await painel();
conferir('15. apagando a parte da Carteira, volta a ser a fatura inteira', /Fatura vencida, sem pagamento/.test(p) && /Só a fatura/.test(p) && /Valor a pagar\s*R\$ 2\.402,36/.test(p), p.slice(0, 300));
// De novo R$ 1.000,00 da Carteira, sem tocar na sugestão: depois de salvar
// o app procura o resto uma vez e pergunta.
await page.click('#folha .btn-parcial'); await page.waitForTimeout(900);
await page.click('#folha .forma-parcial .conta-parcial'); await page.waitForTimeout(500);
await page.click('#escolhaLista .escolha-item:has-text("Carteira")'); await page.waitForTimeout(500);
await page.locator('#folha .forma-parcial .valor-parcial').first().fill('1000,00'); await page.waitForTimeout(400);
await page.click('#folha .btn-salvar-parcial'); await page.waitForTimeout(1500);
const perg = limpo(await page.textContent('#dialogoTitulo').catch(() => '')) + ' · ' + limpo(await page.textContent('#dialogoTexto').catch(() => ''));
conferir('16. depois de salvar, procura o resto no extrato e pergunta', /Achei o resto no extrato/.test(perg) && /R\$ 1\.402,36 saiu do C6 Conta em 10\/12\/2026/.test(perg) && /fatura de dezembro/.test(perg), perg);
await page.click('#dialogoAcoes button:has-text("Sim, é isso")'); await page.waitForTimeout(1500);
p = await painel();
conferir('17. confirmando, a fatura fica paga', /Fatura paga/.test(p) && /Pago em 10\/12\/2026 · C6 Conta/.test(p) && /Pago em 12\/12\/2026 · Carteira/.test(p) && /Valor a pagar\s*R\$ 0,00/.test(p), p.slice(0, 300));
await page.locator('#folha .cartao-faturas-mes').screenshot({ path: dir + '/z228-parcial-paga.png' });

// Outra fatura: só outra pessoa pagou, e fechou o valor.
await page.click('#folha .parcela-linha.parte-paga:has-text("C6 Conta") .tirar-parte'); await page.waitForTimeout(500);
await page.click('#escolhaLista .escolha-item:has-text("Tirar da fatura")'); await page.waitForTimeout(1200);
await page.click('#folha .btn-parcial'); await page.waitForTimeout(900);
await page.locator('#folha .forma-parcial .segmentos button:has-text("Outra pessoa")').click(); await page.waitForTimeout(300);
await page.locator('#folha .forma-parcial .nome-parcial').fill('Cliente Exemplo');
await page.locator('#folha .forma-parcial .valor-parcial').fill('1402,36'); await page.waitForTimeout(300);
await page.click('#folha .btn-salvar-parcial'); await page.waitForTimeout(1500);
p = await painel();
conferir('18. outra pessoa pagou o resto: fatura paga, sem perguntar nada', /Fatura paga/.test(p) && /Pago por Cliente Exemplo/.test(p) && /Valor a pagar\s*R\$ 0,00/.test(p) &&
  !(await page.locator('#dialogoFundo.aberta').count()), p.slice(0, 300));

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
