// Lembrete de backup local para quem não criou a senha dos dados (pedido do
// Vitor em 11/12/2026): sem ela, nada vai para a nuvem, e os dados moram só
// no aparelho. O sino lembra de fazer um backup .finanz; feito, some. Com a
// senha dos dados, não aparece.
import { chromium, dir, ENDERECO, gerarBackup } from '../comum.mjs';
const browser = await chromium.launch();
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

async function contaNova(comSenha) {
  const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2, acceptDownloads: true })).newPage();
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
  await page.evaluate((s) => { localStorage.clear(); if (s) localStorage.setItem('finanz.cofre.auto', 'senha-do-cofre-123'); sessionStorage.clear(); }, comSenha);
  await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
  await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
  const c = page.locator('.ent-campo input');
  await c.nth(0).fill('Vitor'); await c.nth(1).fill('t225-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '@exemplo.com'); await c.nth(3).fill('senha123');
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
  // uma conta com um lançamento, para ter o que proteger
  await page.click('#telaInicio .cartao:has-text("Contas") .cartao-acao'); await page.waitForTimeout(900);
  await page.locator('#folha input.entrada[type=text]').first().fill('Banco Teste');
  await page.click('#folha .btn-ouro'); await page.waitForTimeout(1500);
  return page;
}
async function textoDoSino(page) {
  await page.click('#navegacao button:has-text("Início")').catch(() => {}); await page.waitForTimeout(800);
  await page.click('#telaInicio .marca-sino'); await page.waitForTimeout(1200);
  return limpo(await page.textContent('#folha').catch(() => ''));
}

// sem a senha dos dados
const p1 = await contaNova(false);
let sino = await textoDoSino(p1);
conferir('1. sem a senha dos dados, o sino lembra de fazer um backup local', /Faça um backup dos seus dados/.test(sino) && /nada vai para a nuvem/.test(sino) && /Fazer backup agora/.test(sino), sino.slice(0, 220));
await p1.screenshot({ path: dir + '/z225-sino.png' });
await p1.click('#folha button:has-text("Fazer backup agora")'); await p1.waitForTimeout(1000);
conferir('2. o botão abre o backup com senha', /Backup com senha/.test(limpo(await p1.textContent('#folhaTitulo').catch(() => ''))));
for (let i = 0; i < 4 && await p1.locator('#folha.aberta').count(); i++) { await p1.goBack(); await p1.waitForTimeout(500); }
await p1.click('#navegacao button:has-text("Mais")'); await p1.waitForTimeout(900);
const [baixa] = await Promise.all([p1.waitForEvent('download', { timeout: 20000 }).catch(() => null), gerarBackup(p1)]);
await p1.waitForTimeout(1500);
for (let i = 0; i < 4 && await p1.locator('#folha.aberta').count(); i++) { await p1.goBack(); await p1.waitForTimeout(500); }
sino = await textoDoSino(p1);
conferir('3. com o backup feito, o lembrete some', !!baixa && !/Faça um backup/.test(sino), sino.slice(0, 160));

// com a senha dos dados
const p2 = await contaNova(true);
sino = await textoDoSino(p2);
conferir('4. com a senha dos dados, não aparece', !/Faça um backup/.test(sino), sino.slice(0, 160));

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
