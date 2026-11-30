// Faturas do cartão sem buraco (pedido do Vitor em 01/12/2026): a fatura
// que vence em 07/12 não tinha lançamento e sumia, e a tela pulava de
// novembro para janeiro, sem a parcela 5/6 que devia cair em dezembro.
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
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t216-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const dados = { contas:[{ id: m + '-cartao', nome:'Inter', tipo:'Cartão de crédito', saldoInicial:0, banco:'inter', fechamento:28, vencimento:7, limite:1269000 }],
    lancamentos:[{ id: m + 'p4', tipo:'saida', valor: 201337, descricao:'LOJA EXEMPLO (Parcela 04 de 06)', categoria:'Outros', data:'2026-10-20', contaId: m + '-cartao' }] };
  const f = new File([JSON.stringify({app:'finanz', dados})], 'b.json', {type:'application/json'});
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

await page.click('#navegacao button:has-text("Início")').catch(() => {}); await page.waitForTimeout(900);
await page.locator('#telaInicio .linha-alvo:has-text("Inter")').first().click(); await page.waitForTimeout(1500);
const abas = await page.$$eval('#folha .mes-fatura', ns => ns.map(n => n.childNodes[0].textContent));
conferir('1. os meses seguem sem pular: novembro, dezembro, janeiro', abas.join(',') === 'novembro,dezembro,janeiro', abas.join(','));
await page.click('#folha .mes-fatura:has-text("dezembro")'); await page.waitForTimeout(900);
const dez = limpo(await page.textContent('#folha .cartao-faturas-mes'));
conferir('2. dezembro vence em 07/12 e mostra a parcela 5/6 para lançar', /vence em 07\/12\/2026/.test(dez) && /1 parcela para esta fatura/.test(dez) && /Lançar 5\/6/.test(dez), dez.slice(0, 400));
await page.screenshot({ path: dir + '/z216-dezembro.png' });
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
