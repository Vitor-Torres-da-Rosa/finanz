// Robô do staff (pedido de 27/12/2026): só a conta staff vê o botão com o
// robô do Finanz. Ele abre um pedido para a Claude: texto, "Mostrar" (tela
// toda ou riscar uma parte), print com o risco e as partes embaixo dele.
// O servidor só aceita pedido de staff. Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
import { createHash } from 'node:crypto';
import pg from 'pg';
const db = new pg.Client({ host: '/tmp', port: 55433, user: 'postgres', database: 'caixa_app' });
await db.connect();
const browser = await chromium.launch();

let falhas = 0;
const conferir = (rotulo, ok, achado) => {
  if (!ok) falhas++;
  console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado));
};
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

const criarConta = async (email) => {
  const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
  page.on('pageerror', e => console.log('PAGEERROR:', e.message));
  await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
  await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
  const c = page.locator('.ent-campo input');
  await c.nth(0).fill('Pessoa'); await c.nth(1).fill(email); await c.nth(3).fill('senha123');
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
  await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(4000);
  return page;
};

const sufixo = Date.now() + '-' + process.pid;
const emailComum = 't242-comum-' + sufixo + '@exemplo.com';
const emailStaff = 't242-staff-' + sufixo + '@exemplo.com';
const hash = createHash('sha256').update(emailStaff.toLowerCase()).digest('hex');
await db.query('insert into public.staff (email_hash) values ($1) on conflict do nothing', [hash]);
const inserir = (page) => page.evaluate(async () => {
  const s = JSON.parse(localStorage.getItem('caixa.nuvem.v4'));
  const cfg = window.FINANZ_CONFIG;
  const r = await fetch(cfg.supabaseUrl + '/rest/v1/pedidos_staff', { method: 'POST', body: JSON.stringify({ texto: 'x', user_id: s.usuario.id }),
    headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json', Prefer: 'return=minimal' } });
  return r.status;
});

// ---- conta comum ----
const comum = await criarConta(emailComum);
await comum.waitForTimeout(2000);
conferir('1. conta comum não tem o robô', await comum.locator('#botaoStaff:visible').count() === 0);
const st = await inserir(comum);
conferir('2. conta comum não consegue mandar pedido (servidor recusa)', st >= 400, st);

// ---- conta staff ----
const page = await criarConta(emailStaff);
const erros = []; page.on('pageerror', e => erros.push(e.message));
await page.click('#navegacao button:has-text("Mais")'); await page.waitForTimeout(2500);
conferir('3. conta staff tem o robô no canto', await page.locator('#botaoStaff:visible').count() === 1);
conferir('4. o "+" continua lá', await page.locator('#fab').isVisible());
await page.screenshot({ path: dir + '/t242-robo.png' });
await page.click('#botaoStaff'); await page.waitForTimeout(500);
conferir('5. abre o painel com o campo, Mostrar e o "i"', await page.locator('#painelStaff .staff-campo').count() === 1 &&
  await page.locator('#painelStaff .staff-mostrar').count() === 1 && await page.locator('#painelStaff .dica-i-botao[data-dica="staff.claude.v1"]').count() === 1);
conferir('6. o robô some com o painel aberto', await page.locator('#botaoStaff:visible').count() === 0);
await page.fill('#painelStaff .staff-campo', 'Esse número da saúde financeira está estranho');
await page.screenshot({ path: dir + '/t242-painel.png' });
await page.click('#painelStaff .staff-mostrar'); await page.waitForTimeout(200);
conferir('7. "Mostrar" pergunta: tela toda ou uma parte', await page.locator('#painelStaff .staff-tela-toda:visible').count() === 1 && await page.locator('#painelStaff .staff-parte:visible').count() === 1);
await page.click('#painelStaff .staff-tela-toda'); await page.waitForTimeout(4000);
conferir('8. tela toda: volta com o print e o texto guardado', /Print da tela toda/.test(limpo(await page.textContent('#painelStaff'))) &&
  (await page.inputValue('#painelStaff .staff-campo')) === 'Esse número da saúde financeira está estranho');
await page.click('#painelStaff .staff-mostrar'); await page.waitForTimeout(200);
await page.click('#painelStaff .staff-parte'); await page.waitForTimeout(400);
conferir('9. marcar uma parte: abre a camada de riscar', await page.locator('#staffRisco').count() === 1);
const y = 400;
await page.mouse.move(30, y); await page.mouse.down();
for (let x = 30; x <= 200; x += 10) await page.mouse.move(x, y + (x % 20 ? 6 : -6));
await page.mouse.up();
await page.screenshot({ path: dir + '/t242-riscando.png' });
await page.click('#staffRisco .staff-risco-pronto'); await page.waitForTimeout(4000);
const txt = limpo(await page.textContent('#painelStaff'));
conferir('10. volta com o print riscado e as partes embaixo do risco', /Print com a parte riscada/.test(txt) && /parte\(s\) da tela embaixo do risco/.test(txt), txt.slice(0, 160));
await page.screenshot({ path: dir + '/t242-com-print.png' });
await page.click('#painelStaff .staff-enviar'); await page.waitForTimeout(2500);
conferir('11. enviado: o painel fecha', await page.locator('#painelStaff').count() === 0);
const { rows } = await db.query("select texto, length(imagem) as tam, left(imagem, 23) as ini, contexto from public.pedidos_staff where texto like 'Esse número%' order by criado_em desc limit 1");
const r = rows[0] || {};
conferir('12. o pedido chegou no servidor com texto, print e contexto', !!rows.length && r.ini === 'data:image/jpeg;base64,' && r.tam > 5000 &&
  r.contexto.tela === 'mais' && r.contexto.modo === 'parte' && r.contexto.marcados.length > 0, JSON.stringify(r.contexto || {}).slice(0, 300));
await page.evaluate(() => { const b = document.getElementById('painelStaff'); if (b) b.remove(); });
await page.click('#telaMais .pp-entrada'); await page.waitForTimeout(900);
await page.locator('#blocoPro .pp-item-fotos .pp-ver').click(); await page.waitForTimeout(1200);
await page.goBack(); await page.waitForTimeout(600);
await page.click('#telaMais .botao-staff'); await page.waitForTimeout(2500);
const ti = limpo(await page.textContent('#folha .cartao-interesse-pro'));
conferir('12b. o Staff mostra o interesse no PRO', /Interesse no PRO/.test(ti) && /Fotos de nota sem limite/.test(ti) && /pessoa/.test(ti), ti.slice(0, 160));
await page.screenshot({ path: dir + '/t242-interesse.png' });
conferir('13. sem erro na página', !erros.length, erros.join(' | '));
await db.query("delete from public.pedidos_staff where texto like 'Esse número%' or texto = 'x'");
await db.end();
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
