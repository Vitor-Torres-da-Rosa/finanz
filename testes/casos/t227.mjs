// App para Android (pedido do Vitor em 12/12/2026): em Mais, "Baixar o app
// para Android" só no navegador do Android; a folha explica a instalação e
// o botão leva ao finanz.apk de Releases. Dentro do próprio APK (o Chrome
// abre com referrer android-app://, guardado na sessão), a linha some.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

async function contaNova(ua) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, userAgent: ua });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto(ENDERECO, { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1600);
  await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
  const c = page.locator('.ent-campo input');
  await c.nth(0).fill('Fulana'); await c.nth(1).fill('t227-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '@exemplo.com'); await c.nth(3).fill('senha123');
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
  for (let i = 0; i < 4 && await page.locator('#folha.aberta').count(); i++) { await page.goBack(); await page.waitForTimeout(500); }
  return page;
}
const irMais = async (page) => { await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(900); };

// Android, no navegador
const and = await contaNova(ANDROID);
await irMais(and);
conferir('1. no Android, Mais mostra "Baixar o app para Android"', await and.locator('#telaMais .botao-apk').count() === 1);
await and.click('#telaMais .botao-apk'); await and.waitForTimeout(900);
const folha = limpo(await and.textContent('#folha'));
conferir('2. a folha explica a instalação e o aviso do Play Protect', /App para Android/.test(folha) && /finanz\.apk/.test(folha) && /Play Protect/.test(folha) && /se atualiza sozinho/.test(folha), folha.slice(0, 160));
conferir('3. e tem o "i"', await and.locator('#folha [data-dica^="mais.apk"]').count() === 1);
await and.screenshot({ path: dir + '/z227-folha.png' });
let pedido = '';
await and.route('https://github.com/**', (r) => { pedido = r.request().url(); r.fulfill({ status: 200, contentType: 'text/plain', body: 'apk' }); });
await and.click('#folha .btn-baixar-apk'); await and.waitForTimeout(1500);
conferir('4. "Baixar o APK" leva ao finanz.apk de Releases', pedido === 'https://github.com/Vitor-Torres-da-Rosa/finanz/releases/latest/download/finanz.apk', pedido);

// Dentro do APK
const apk = await contaNova(ANDROID);
await apk.evaluate(() => sessionStorage.setItem('finanz.noApk', '1'));
await apk.reload({ waitUntil: 'networkidle' }); await apk.waitForTimeout(2500);
for (let i = 0; i < 4 && await apk.locator('#folha.aberta').count(); i++) { await apk.goBack(); await apk.waitForTimeout(500); }
await irMais(apk);
conferir('5. dentro do próprio APK, a linha não aparece', await apk.locator('#telaMais .botao-apk').count() === 0);

// Fora do Android
const outro = await contaNova(undefined);
await irMais(outro);
conferir('6. fora do Android (iPhone, computador), a linha não aparece', await outro.locator('#telaMais .botao-apk').count() === 0);

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
