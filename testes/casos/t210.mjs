// A porcentagem de Receitas e Despesas no Início diz contra o quê compara
// e quanto foi (pedidos do Vitor em 30/11/2026): "vs out: R$ …", bem
// pequeno, embaixo da porcentagem.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();

await page.clock.setFixedTime(new Date(2026, 10, 30, 9, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.setItem('finanz.privado', '0'); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t210-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const L = (id, tipo, valor, data) => ({ id: m + id, tipo, valor, descricao: 'L ' + id, categoria: 'Outros', data, contaId: m + 'c' });
  const dados = { contas: [{ id: m + 'c', nome: 'Banco', tipo: 'Conta corrente', saldoInicial: 0 }],
    lancamentos: [L('a', 'entrada', 100000, '2026-10-05'), L('b', 'saida', 50000, '2026-10-06'),
                  L('c', 'entrada', 118600, '2026-11-05'), L('d', 'saida', 42700, '2026-11-06')] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
await page.click('#dialogoAcoes button').catch(() => {}); await page.waitForTimeout(800);
const kpi = await page.evaluate(() => [...document.querySelectorAll('#telaInicio .kpi-tile')].slice(0, 2).map(k => {
  const v = k.querySelector('.variacao'); const c = k.querySelector('.variacao-contra');
  return { texto: (v ? v.textContent : '') + ' | ' + (c ? c.textContent : ''), fonte: c ? parseFloat(getComputedStyle(c).fontSize) : 0 };
}));
conferir('1. receitas: "↑ 18,6%" e embaixo "vs out: R$ 1.000,00"', kpi[0] && /↑\s*18,6%\s*\|\s*vs out:\s*R\$\s*1\.000,00/.test(kpi[0].texto), kpi[0] && kpi[0].texto);
conferir('2. despesas: "↓ 14,6%" e embaixo "vs out: R$ 500,00"', kpi[1] && /↓\s*14,6%\s*\|\s*vs out:\s*R\$\s*500,00/.test(kpi[1].texto), kpi[1] && kpi[1].texto);
conferir('3. o "vs out" é pequeno', kpi[0] && kpi[0].fonte > 0 && kpi[0].fonte <= 11, kpi[0] && kpi[0].fonte);
await page.locator('#telaInicio .kpis').screenshot({ path: dir + '/z210-vs-mes.png' });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
