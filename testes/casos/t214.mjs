// Fatura do Inter (pedido do Vitor em 01/12/2026): o débito automático
// parcial ("DEB AUT PARCIAL") e o estorno dele ("EST DEB AUTOM PARCIAL
// MAN") viravam gastos de R$ 500,00. Não são compra no cartão. E o resumo
// dizia "De 07/08/2026 a 16/07/2026", de trás para a frente.
import { chromium, dir, amostras, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t214-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const dados = { contas:[{ id: m + '-cartao', nome:'Inter Cartão', tipo:'Cartão de crédito', saldoInicial:0,
                            banco:'inter', fechamento:3, vencimento:10, limite:1000000 }], lancamentos:[] };
  const f = new File([JSON.stringify({app:'finanz', dados})], 'b.json', {type:'application/json'});
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

page.on('filechooser', async fc => { await fc.setFiles(amostras + '/inter-fatura-deb-parcial.pdf'); });
await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(800);
await page.click('#telaMais .linha:has-text("Importar extrato")');
await page.waitForSelector('#folha .item-extrato', { timeout: 60000 }); await page.waitForTimeout(800);
const itens = await page.$$eval('#folha .item-extrato', ns => ns.map(n => n.textContent.replace(/\s+/g, ' ').trim()));
console.log(itens.join('\n'));
conferir('1. só a compra parcelada entra', itens.length === 1 && /LOJA EXEMPLO/.test(itens[0]) && /16\/07\/2026/.test(itens[0]), itens.length + ' itens');
conferir('2. o débito automático parcial, o estorno dele, o pagamento da fatura e o pagamento on-line ficam de fora', !itens.some(t => /DEB AUT|PAGAMENTO DE FATURA|PAGAMENTO ON LINE/i.test(t)));
const tela = limpo(await page.textContent('#folha'));
conferir('3. gastos R$ 2.013,37', /Gastos R\$ 2\.013,37/.test(tela), (tela.match(/Gastos R\$ [\d.,]+/) || [''])[0]);
conferir('4. o período vai da data mais velha para a mais nova', /De 16\/07\/2026 a 16\/07\/2026/.test(tela), (tela.match(/De \S+ a \S+/) || [''])[0]);
await page.screenshot({ path: dir + '/z214-fatura-inter.png' });
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
