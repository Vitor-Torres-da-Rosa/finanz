// Total a pagar nos cartões (pedido do Vitor em 03/12/2026): aparecia
// R$ 0,00 com duas faturas por pagar, porque a conta tirava de todas as
// compras todos os pagamentos de fatura, até os de faturas nunca
// importadas. Agora é o que falta pagar nas faturas que já começaram (a
// aberta, a fechada e a vencida); a paga e as parcelas futuras não entram.
import { chromium, dir, amostras, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();
const folha = () => page.locator('#folha');

await page.clock.setFixedTime(new Date(2026, 11, 3, 10, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t222-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const dados = { contas:[{ id: m + '-cc', nome:'Banco Inter', tipo:'Conta corrente', saldoInicial:500000 },
      { id: m + '-cartao', nome:'Inter', tipo:'Cartão de crédito', saldoInicial:0, banco:'inter', fechamento:28, vencimento:7, limite:1269000 }],
    lancamentos:[
      { id: m + 'o1', tipo:'saida', valor: 100000, descricao:'LOJA OUTUBRO', categoria:'Outros', data:'2026-11-07', fatura:'2026-10', contaId: m + '-cartao' },
      { id: m + 'pg', tipo:'saida', valor: 100000, descricao:'Pagamento efetuado fatura cartao', categoria:'Financeiro', subcategoria:'Pagamento de fatura', data:'2026-11-07', contaId: m + '-cc' },
      { id: m + 'pv', tipo:'saida', valor: 278730, descricao:'PAGAMENTO FATURA ANTIGA', categoria:'Financeiro', subcategoria:'Pagamento de fatura', data:'2026-10-07', contaId: m + '-cc' },
      { id: m + 'd1', tipo:'saida', valor: 296696, descricao:'LOJA DEZEMBRO', categoria:'Outros', data:'2026-12-07', fatura:'2026-11', contaId: m + '-cartao' },
      { id: m + 'j1', tipo:'saida', valor: 247409, descricao:'LOJA JANEIRO', categoria:'Outros', data:'2026-12-02', contaId: m + '-cartao' },
      { id: m + 'f1', tipo:'saida', valor: 50000, descricao:'LOJA FUTURA (Parcela 3/3)', categoria:'Outros', data:'2027-02-07', fatura:'2027-01', contaId: m + '-cartao' }
    ] };
  const f = new File([JSON.stringify({app:'finanz', dados})], 'b.json', {type:'application/json'});
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

await page.click('#navegacao button:has-text("Início")').catch(() => {}); await page.waitForTimeout(900);
const ini = limpo(await page.textContent('#telaInicio'));
conferir('1. total a pagar nos cartões: dezembro (R$ 2.966,96) + janeiro aberta (R$ 2.474,09), sem a paga e sem a parcela futura',
  /Total a pagar nos cartões\s*R\$ 5\.441,05/.test(ini), (ini.match(/Total a pagar nos cartões.{0,30}/) || [''])[0]);
// Desde 15/12/2026 o patrimônio só desconta a fatura que vence no mês (a
// de dezembro); a de janeiro fica de fora até o mês virar.
conferir('2. o patrimônio desconta só a fatura de dezembro: R$ 5.000,00 − R$ 1.000,00 − R$ 2.787,30 − R$ 2.966,96 = −R$ 1.754,26',
  /Patrimônio líquido\s*i?\s*-R\$ 1\.754,26/.test(ini), (ini.match(/Patrimônio líquido.{0,30}/) || [''])[0]);
await page.screenshot({ path: dir + '/z222-inicio.png', fullPage: true });
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
