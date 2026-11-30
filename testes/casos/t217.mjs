// Compras do cartão contam no mês do pagamento da fatura (pedido do Vitor
// em 01/12/2026): no Inter (fecha 28, vence 7) as compras ficam no dia 28
// do mês de antes; o pagamento de 07/11 saía de novembro e as compras
// caíam em outubro, e novembro perdia o valor da fatura.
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
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t217-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const dados = { contas:[{ id: m + '-cc', nome:'Banco Inter', tipo:'Conta corrente', saldoInicial:500000, banco:'inter' },
                          { id: m + '-cartao', nome:'Inter', tipo:'Cartão de crédito', saldoInicial:0, banco:'inter', fechamento:28, vencimento:7, limite:1269000 }],
    lancamentos:[
      { id: m + 'c1', tipo:'saida', valor: 100000, descricao:'LOJA EXEMPLO', categoria:'Moradia', data:'2026-10-28', contaId: m + '-cartao' },
      { id: m + 'pg', tipo:'saida', valor: 100000, descricao:'Pagamento efetuado fatura cartao', categoria:'Financeiro', subcategoria:'Pagamento de fatura', data:'2026-11-07', contaId: m + '-cc' },
      { id: m + 'c2', tipo:'saida', valor: 30000, descricao:'OUTRA LOJA', categoria:'Moradia', data:'2026-11-28', contaId: m + '-cartao' },
      { id: m + 'x1', tipo:'saida', valor: 5000, descricao:'Padaria', categoria:'Alimentação', data:'2026-11-10', contaId: m + '-cc' }
    ] };
  const f = new File([JSON.stringify({app:'finanz', dados})], 'b.json', {type:'application/json'});
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

await page.click('#navegacao button:has-text("Início")').catch(() => {}); await page.waitForTimeout(1200);
const ini = limpo(await page.textContent('#telaInicio'));
conferir('1. novembro: despesas = a compra de 28/10 (paga em 07/11) + a padaria; sem o pagamento e sem a compra ainda não paga',
  /Despesas\s*›?\s*R\$ 1\.050,00/.test(ini), (ini.match(/Despesas.{0,40}/) || [''])[0]);
await page.click('#navegacao button:has-text("Transações")'); await page.waitForTimeout(1200);
const nov = limpo(await page.textContent('#telaTransacoes'));
conferir('2. a compra ainda não paga diz que conta quando a fatura for paga', /OUTRA LOJA.{0,80}conta quando a fatura for paga/.test(nov) && !/não conta como despesa.{0,5}OUTRA/.test(nov), (nov.match(/OUTRA LOJA.{0,100}/) || [''])[0]);
await page.click('#telaTransacoes button[aria-label*="anterior"], #telaTransacoes .seta-mes:first-child, #telaTransacoes button:has-text("‹")').catch(() => {}); await page.waitForTimeout(1200);
const out = limpo(await page.textContent('#telaTransacoes'));
conferir('3. em outubro, a compra de 28/10 diz que conta em novembro, com o pagamento', /LOJA EXEMPLO.{0,80}conta em novembro, com o pagamento/.test(out), (out.match(/LOJA EXEMPLO.{0,100}/) || [out.slice(0, 120)])[0]);
await page.screenshot({ path: dir + '/z217-outubro.png' });
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
