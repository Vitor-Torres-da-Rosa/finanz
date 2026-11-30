// Fatura do cartão no mês do vencimento (pedido do Vitor em 01/12/2026):
// as compras que vieram da fatura do banco ficavam no dia do fechamento
// (no Inter, 28 do mês de antes) e a fatura de dezembro aparecia em
// novembro. Agora ficam no dia do vencimento, com a fatura gravada; as que
// já estavam no dia do fechamento passam sozinhas para o vencimento.
import { chromium, dir, amostras, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 10, 30, 15, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t218-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const dados = { contas:[{ id: m + '-cc', nome:'Banco Inter', tipo:'Conta corrente', saldoInicial:500000, banco:'inter' },
                          { id: m + '-cartao', nome:'Inter', tipo:'Cartão de crédito', saldoInicial:0, banco:'inter', fechamento:28, vencimento:7, limite:1269000 }],
    lancamentos:[
      { id: m + 'c1', tipo:'saida', valor: 100000, descricao:'LOJA EXEMPLO (Parcela 2/6)', categoria:'Moradia', data:'2026-10-28', contaId: m + '-cartao', importacaoId: 'imp' + m },
      { id: m + 'c3', tipo:'saida', valor: 7000, descricao:'MERCADO A MAO', categoria:'Mercado', data:'2026-10-28', contaId: m + '-cartao' },
      { id: m + 'pg', tipo:'saida', valor: 107000, descricao:'Pagamento efetuado fatura cartao', categoria:'Financeiro', subcategoria:'Pagamento de fatura', data:'2026-11-07', contaId: m + '-cc' },
      { id: m + 'c2', tipo:'saida', valor: 30000, descricao:'OUTRA LOJA (Parcela 3/6)', categoria:'Moradia', data:'2026-11-28', contaId: m + '-cartao', importacaoId: 'imp' + m }
    ] };
  const f = new File([JSON.stringify({app:'finanz', dados})], 'b.json', {type:'application/json'});
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

await page.click('#navegacao button:has-text("Início")').catch(() => {}); await page.waitForTimeout(1200);
const lanc = await page.evaluate(() => (window.__finanzTeste && window.__finanzTeste.estado ? window.__finanzTeste.estado().lancamentos : null));
await page.click('#navegacao button:has-text("Transações")'); await page.waitForTimeout(1200);
const nov = limpo(await page.textContent('#telaTransacoes'));
conferir('1. a compra que veio da fatura passou do dia 28/10 para o vencimento, 07/11, e está em novembro',
  /Sábado, 7 de novembro.{0,400}LOJA EXEMPLO/i.test(nov), (nov.match(/7 de novembro.{0,200}/i) || [nov.slice(0, 150)])[0]);
conferir('2. a da fatura que vence em 07/12 saiu de novembro', !/OUTRA LOJA/.test(nov));
conferir('3. a compra lançada à mão no dia 28/10 fica onde estava (não está em novembro)', !/MERCADO A MAO/.test(nov));
await page.click('#navegacao button:has-text("Início")'); await page.waitForTimeout(1200);
const ini = limpo(await page.textContent('#telaInicio'));
conferir('4. novembro: despesas = as compras da fatura paga em 07/11 (R$ 1.000,00 + R$ 70,00), sem o pagamento',
  /Despesas\s*›?\s*R\$ 1\.070,00/.test(ini), (ini.match(/Despesas.{0,40}/) || [''])[0]);
await page.locator('#telaInicio .linha-alvo:has(.vence-cartao)').first().click(); await page.waitForTimeout(1500);
const abas = await page.$$eval('#folha .mes-fatura', ns => ns.map(n => n.childNodes[0].textContent));
await page.click('#folha .mes-fatura:has-text("novembro")'); await page.waitForTimeout(900);
const fnov = limpo(await page.textContent('#folha .cartao-faturas-mes'));
conferir('5. a fatura de novembro (vence 07/11) tem as duas compras e está paga', /LOJA EXEMPLO/.test(fnov) && /MERCADO A MAO/.test(fnov) && /Paga/i.test(fnov), abas.join(',') + ' | ' + fnov.slice(0, 300));
await page.click('#folha .mes-fatura:has-text("dezembro")'); await page.waitForTimeout(900);
const fdez = limpo(await page.textContent('#folha .cartao-faturas-mes'));
conferir('6. a de dezembro (vence 07/12) tem a outra compra', /OUTRA LOJA/.test(fdez) && /vence em 07\/12\/2026/.test(fdez), fdez.slice(0, 300));
await page.screenshot({ path: dir + '/z218-dezembro.png' });
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
