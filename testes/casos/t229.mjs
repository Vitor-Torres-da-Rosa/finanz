// Pedido do Vitor em 15/12/2026: o patrimônio desconta só a fatura do
// cartão que vence no mês (ou já venceu) e não foi paga. Em dezembro, a
// fatura que vence em janeiro fica de fora. Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 11, 15, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Fulana'); await c.nth(1).fill('t229-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

const restaurar = (comVencida) => page.evaluate((comVencida) => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const conta = m + 'cc', cart = m + 'cart', cart2 = m + 'cart2';
  const L = (id, contaId, tipo, valor, descricao, data) => ({ id: m + id, tipo, valor, descricao, categoria: 'Compras', data, contaId });
  const lanc = [
    // Fatura que vence em 10/01/2027 (compras de 04/12 em diante): fora.
    L('a', cart, 'saida', 200000, 'LOJA EXEMPLO', '2026-12-08'),
    // Fatura que vence em 07/12 no outro cartão, paga: fora.
    L('b', cart2, 'saida', 50000, 'MERCADO EXEMPLO', '2026-11-20'),
    L('c', conta, 'saida', 50000, 'Pagamento fatura cartão', '2026-12-07')];
  // Fatura de dezembro (vence 10/12) sem pagamento: desconta.
  if (comVencida) lanc.push(L('d', cart, 'saida', 30000, 'POSTO EXEMPLO', '2026-11-25'));
  const dados = {
    contas: [{ id: conta, nome: 'Conta Exemplo', tipo: 'Conta corrente', saldoInicial: 500000 },
             { id: cart, nome: 'Cartão Um', tipo: 'Cartão de crédito', saldoInicial: 0, fechamento: 3, vencimento: 10, limite: 1000000 },
             { id: cart2, nome: 'Cartão Dois', tipo: 'Cartão de crédito', saldoInicial: 0, fechamento: 28, vencimento: 7, limite: 1000000 }],
    lancamentos: lanc };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}), comVencida);

await restaurar(false);
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(1000);
let pat = limpo(await page.textContent('#telaInicio .heroi-valor'));
let total = limpo(await page.textContent('#telaInicio .cartao:has-text("Total a pagar nos cartões")').catch(() => ''));
conferir('1. a fatura que vence em janeiro não desconta do patrimônio', pat === 'R$ 4.500,00', pat);
conferir('2. mas continua no "Total a pagar nos cartões"', /Total a pagar nos cartões\s*R\$ 2\.000,00/.test(total), total.slice(-60));
conferir('3. o patrimônio ganhou o "i"', (await page.locator('#telaInicio .heroi-topo .dica-i-botao').count()) === 1);
await page.click('#telaInicio .heroi-topo .dica-i-botao'); await page.waitForTimeout(500);
const dica = limpo(await page.textContent('body'));
conferir('3b. o "i" explica a fatura do mês', /A fatura do mês que vem só entra quando o mês virar/.test(dica));
await page.mouse.click(8, 830); await page.waitForTimeout(700);
// Um "i" só, no patrimônio, explica todos os números (pedido de 15/12/2026).
conferir('3c. os quadros de baixo não têm "i" próprio', (await page.locator('#telaInicio .kpi-tile .dica-i-botao').count()) === 0);
conferir('3d. o "i" do patrimônio explica Receitas, Despesas, Estimativa e Investido', /Receitas:/.test(dica) && /Despesas:/.test(dica) && /Estimativa:/.test(dica) && /Investido:/.test(dica));
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1500);
await restaurar(true);
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(1000);
pat = limpo(await page.textContent('#telaInicio .heroi-valor'));
conferir('4. a fatura de dezembro vencida e sem pagamento desconta', pat === 'R$ 4.200,00', pat);

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
