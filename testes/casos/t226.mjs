// Versão para computador (pedido do Vitor em 12/12/2026): numa tela larga,
// o menu vai para a lateral, com a marca e o "Novo lançamento"; os cartões
// ficam em duas colunas; as folhas abrem como janela no meio e fecham
// clicando fora ou no Esc. No celular, nada muda.
// E o quadro "Taxas do Banco Central" sem internet não flutua mais por cima
// da tela (usava a classe dos avisos do topo, com position: fixed).
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };

async function contaNova(largura, altura) {
  const page = await (await browser.newContext({ viewport: { width: largura, height: altura }, deviceScaleFactor: 1 })).newPage();
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto(ENDERECO, { waitUntil: 'networkidle' }); await page.waitForTimeout(400);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForTimeout(1600);
  await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
  const c = page.locator('.ent-campo input');
  await c.nth(0).fill('Fulana'); await c.nth(1).fill('t226-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '@exemplo.com'); await c.nth(3).fill('senha123');
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
  for (let i = 0; i < 4 && await page.locator('#folha.aberta').count(); i++) { await page.goBack(); await page.waitForTimeout(500); }
  return page;
}
const caixa = (page, sel) => page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }, sel);

// ---- computador ----
const pc = await contaNova(1440, 900);
const nav = await caixa(pc, '#navegacao');
conferir('1. o menu fica na lateral esquerda, de cima a baixo', nav && nav.x === 0 && nav.y === 0 && nav.h === 900 && nav.w < 300, JSON.stringify(nav));
const botoes = await pc.evaluate(() => [...document.querySelectorAll('#navegacao button')].map(b => Math.round(b.getBoundingClientRect().y)));
conferir('2. as abas ficam uma embaixo da outra', botoes.length === 5 && botoes.every((y, i) => i === 0 || y > botoes[i - 1]), botoes.join(','));
conferir('3. a marca aparece na lateral', await pc.locator('#navegacao .nav-marca').isVisible());
const fab = await caixa(pc, '#fab');
conferir('4. o "+" vira o botão "Novo lançamento" da lateral', fab && fab.x < 40 && fab.w > 150 && await pc.locator('#fab .fab-rotulo').isVisible(), JSON.stringify(fab));
const heroi = await caixa(pc, '#telaInicio .cartao-heroi'), kpis = await caixa(pc, '#telaInicio .kpis');
conferir('5. no Início, patrimônio e os quadros ficam lado a lado', heroi && kpis && Math.abs(heroi.y - kpis.y) < 4 && kpis.x > heroi.x + heroi.w, JSON.stringify([heroi, kpis]));
await pc.screenshot({ path: dir + '/z226-inicio.png' });
await pc.click('#fab'); await pc.waitForTimeout(600);
conferir('6. o menu do "Novo lançamento" abre embaixo dele', (await caixa(pc, '.menu-novo')).y > fab.y + fab.h - 2);
await pc.click('.menu-novo-item[data-opcao="saida"]'); await pc.waitForTimeout(1200);
const folha = await caixa(pc, '#folha');
const centro = folha.x + folha.w / 2, meioDoConteudo = nav.w + (1440 - nav.w) / 2;
conferir('7. a folha abre como janela no meio do conteúdo', Math.abs(centro - meioDoConteudo) < 4 && folha.w <= 680 && folha.y > 0 && folha.y + folha.h < 900, JSON.stringify(folha));
await pc.screenshot({ path: dir + '/z226-folha.png' });
await pc.keyboard.press('Escape'); await pc.waitForTimeout(700);
conferir('8. Esc fecha a folha', await pc.locator('#folha.aberta').count() === 0);
await pc.click('#navegacao button:has-text("Mais")'); await pc.waitForTimeout(900);
await pc.click('#telaMais .botao-proteja'); await pc.waitForTimeout(1000);
await pc.mouse.click(1420, 450); await pc.waitForTimeout(700);
conferir('9. clicar fora também fecha', await pc.locator('#folha.aberta').count() === 0);
await pc.click('#navegacao button:has-text("Invest")'); await pc.waitForTimeout(2500);
const posAviso = await pc.evaluate(() => { const e = document.querySelector('.quadro-rf.quadro-aviso'); return e ? getComputedStyle(e).position : 'sem aviso'; });
conferir('10. sem as taxas do Banco Central, o aviso fica no lugar dele (não flutua por cima)', posAviso !== 'fixed' && await pc.locator('#telaInvestimentos .quadro-rf.aviso').count() === 0, posAviso);

// ---- "Site para computador" do Chrome no celular: 980px ----
const meio = await contaNova(980, 1800);
const navMeio = await caixa(meio, '#navegacao');
conferir('10b. com 980px (o modo computador do Chrome no celular), já vem o menu na lateral', navMeio && navMeio.x === 0 && navMeio.y === 0 && navMeio.w < 300, JSON.stringify(navMeio));

// ---- celular: nada muda ----
const cel = await contaNova(390, 844);
const navCel = await caixa(cel, '#navegacao');
conferir('11. no celular, o menu continua embaixo', navCel && navCel.y > 700 && navCel.w === 390, JSON.stringify(navCel));
conferir('12. no celular, o "+" continua redondo, sem o texto, e a marca da lateral não aparece',
  !(await cel.locator('#fab .fab-rotulo').isVisible()) && !(await cel.locator('#navegacao .nav-marca').isVisible()) && (await caixa(cel, '#fab')).w < 70);
const folhaCel = await (async () => { await cel.click('#fab'); await cel.waitForTimeout(500); await cel.click('.menu-novo-item[data-opcao="saida"]'); await cel.waitForTimeout(1000); return caixa(cel, '#folha'); })();
conferir('13. no celular, a folha continua subindo de baixo, na largura toda', folhaCel.w === 390 && folhaCel.y + folhaCel.h >= 843, JSON.stringify(folhaCel));

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
