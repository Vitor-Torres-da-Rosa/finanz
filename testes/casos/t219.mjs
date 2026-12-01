// Gasto à mão no cartão (pedido do Vitor em 01/12/2026): na tela do
// cartão, "+ Gasto no cartão" abre a despesa já no cartão e na fatura que
// está na tela; salvando, volta para o cartão com o gasto na fatura.
import { chromium, dir, amostras, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();
const folha = () => page.locator('#folha');

await page.clock.setFixedTime(new Date(2026, 11, 1, 10, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t219-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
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
await page.locator('#telaInicio .linha-alvo:has(.vence-cartao)').first().click(); await page.waitForTimeout(1500);
conferir('1. a tela do cartão tem "+ Gasto no cartão"', await page.locator('#folha button:has-text("+ Gasto no cartão")').count() === 1);
await page.click('#folha button:has-text("+ Gasto no cartão")'); await page.waitForTimeout(1000);
const form = limpo(await folha().textContent());
const fatura = limpo(await page.textContent('#folha .fatura-mes'));
conferir('2. abre a despesa no cartão Inter, na fatura aberta (vence em 07/01)', /Cartão de crédito\s*Inter/.test(form) && /janeiro de 2027/i.test(fatura), fatura + ' | ' + form.slice(0, 160));
const v = folha().locator('.valor-grande');
await v.click(); for (let i = 0; i < 12; i++) await v.press('Backspace');
await v.type('8990'); await page.waitForTimeout(250);
await folha().locator('input.entrada[type=text]').first().fill('Farmácia');
await page.screenshot({ path: dir + '/z219-gasto.png' });
await page.click('#folha .btn-ouro:has-text("Salvar")'); await page.waitForTimeout(1800);
const volta = (await page.locator('#folha.aberta').count()) ? limpo(await page.textContent('#folha')) : '';
conferir('3. salvando, volta para o cartão com o gasto na fatura', /Faturas/.test(volta) && /Farmácia/.test(volta) && /R\$ 89,90/.test(volta), volta.slice(0, 300));
await page.screenshot({ path: dir + '/z219-cartao.png' });
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
