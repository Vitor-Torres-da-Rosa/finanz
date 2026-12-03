// Fatura do Inter com estorno e parcelas antecipadas (pedido do Vitor em
// 01/12/2026): o crédito "+ R$ 299,91" virava gasto; as 6 parcelas que já
// vinham na fatura ainda ofereciam "lançar as próximas"; e a parcela 2/6
// já lançada com centavos de diferença entrava de novo.
import { chromium, dir, amostras, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 11, 1, 10, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t220-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const dados = { contas:[{ id: m + '-cartao', nome:'Inter Cartão', tipo:'Cartão de crédito', saldoInicial:0, banco:'inter', fechamento:28, vencimento:7, limite:1269000 }],
    lancamentos:[{ id: m + 'f2', tipo:'saida', valor: 46072, descricao:'FULANA DE TAL (Parcela 2/6)', categoria:'Outros', data:'2026-12-07', fatura:'2026-11', contaId: m + '-cartao' }] };
  const f = new File([JSON.stringify({app:'finanz', dados})], 'b.json', {type:'application/json'});
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

page.on('filechooser', async fc => { await fc.setFiles(amostras + '/inter-fatura-credito.pdf'); });
await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(800);
await page.click('#telaMais .linha:has-text("Importar extrato")');
await page.waitForSelector('#folha .item-extrato', { timeout: 60000 }); await page.waitForTimeout(800);
const itens = await page.$$eval('#folha .item-extrato', ns => ns.map(n => n.textContent.replace(/\s+/g, ' ').trim()));
console.log(itens.join('\n'));
conferir('1. 9 itens: o pagamento on-line fica de fora', itens.length === 9 && !itens.some(t => /PAGAMENTO ON LINE/.test(t)), itens.length + ' itens');
const credito = itens.find(t => /12\/11\/2026/.test(t)) || '';
conferir('2. o "+ R$ 299,91" é crédito, não gasto', /\+ R\$\s*299,91/.test(credito), credito);
const fulana = itens.find(t => /FULANA/.test(t)) || '';
conferir('3. a parcela 2/6 já lançada (R$ 460,72) é reconhecida, mesmo com R$ 460,69', /já existe · parcela já lançada/.test(fulana), fulana);
conferir('4. as parcelas do Mercado Livre não oferecem "lançar as próximas": a fatura já traz todas', !itens.some(t => /MERCADOLIVRE/.test(t) && /nas próximas faturas/.test(t)));
const tela = limpo(await page.textContent('#folha'));
conferir('5. créditos R$ 299,91 e gastos R$ 334,91 (sem a parcela repetida)', /Créditos R\$ 299,91/.test(tela) && /Gastos R\$ 334,91/.test(tela), (tela.match(/Créditos.{0,40}/) || [''])[0]);
await page.screenshot({ path: dir + '/z220-fatura-inter.png', fullPage: true });
await page.click('#folha button:has-text("Importar")'); await page.waitForTimeout(700);
await page.click('#dialogoAcoes button:has-text("Sim, pode lançar")'); await page.waitForTimeout(2000);
await page.click('#navegacao button:has-text("Transações")'); await page.waitForTimeout(1200);
const trans = limpo(await page.textContent('#telaTransacoes'));
conferir('6. importando, a parcela já lançada fica com o valor da fatura do banco (R$ 460,69)', /FULANA DE TAL \(Parcela 2\/6\).{0,60}R\$ 460,69/.test(trans) && !/460,72/.test(trans), (trans.match(/FULANA.{0,80}/) || [trans.slice(0, 120)])[0]);
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
