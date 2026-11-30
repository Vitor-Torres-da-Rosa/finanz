// Extrato do Itaú sem a palavra "Itaú" no texto (pedido do Vitor em
// 30/11/2026): baixado com um nome qualquer ("extrato.pdf"), o app achava
// que era do Inter (por causa de um boleto pago ao BANCO INTER SA) e lia
// as linhas de saldo do dia como "Entrada". Agora reconhece o Itaú pelos
// termos do topo ("Limite da Conta utilizado", "Período de visualização").
import fs from 'node:fs';
import { chromium, dir, amostras, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 10, 19, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t209-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

for (const nome of ['Banco Inter', 'Itaú']) {
  await page.click('#telaInicio .cartao-acao:has-text("+ Nova")'); await page.waitForTimeout(500);
  await page.locator('#folha input.entrada[type=text]').first().fill(nome);
  await page.click('#folha .btn-ouro'); await page.waitForTimeout(900);
}
page.on('filechooser', async fc => { await fc.setFiles({ name: 'extrato.pdf', mimeType: 'application/pdf', buffer: fs.readFileSync(amostras + '/itau-sem-nome.pdf') }); });
await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(800);
await page.click('#telaMais .linha:has-text("Importar extrato")');
await page.waitForSelector('#folha .item-extrato', { timeout: 60000 }); await page.waitForTimeout(800);
const itens = await page.$$eval('#folha .item-extrato', ns => ns.map(n => n.textContent.replace(/\s+/g, ' ').trim()));
const tela = limpo(await page.textContent('#folha'));
console.log(itens.join('\n'));
conferir('1. reconhece o Itaú pelo conteúdo, mesmo com o arquivo chamado "extrato.pdf"', /Itaú\s*Extrato de conta/.test(tela) && /Conta\s*Itaú/.test(tela), (tela.match(/Conferir o extrato.{0,80}/) || [''])[0]);
conferir('2. as linhas de saldo do dia não viram "Entrada"', itens.length === 10 && !itens.some(t => /^✓?\s*Entrada\b/.test(t)) && !/3\.307,01|5\.131,97/.test(itens.join(' ')), itens.length + ' itens');
conferir('3. o boleto pago ao Banco Inter é uma saída do Itaú', itens.some(t => /PAGAMENTO DE BOLETO BANCO INTER SA.*− R\$ 2\.013,37/.test(t)));
await page.screenshot({ path: dir + '/z209-itau-sem-nome.png' });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
