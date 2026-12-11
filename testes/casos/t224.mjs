// Simulador de juros compostos em Investir (pedido do Vitor em 11/12/2026):
// valor inicial, aporte por mês, rentabilidade e prazo, e o app mostra a
// estimativa: quanto junta, quanto foi seu e quanto foram juros.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();
const folha = () => page.locator('#folha');
const dinheiro = async (loc, d) => { await loc.click(); for (let i = 0; i < 14; i++) await loc.press('Backspace'); await loc.type(d); await page.waitForTimeout(150); };
const texto = async (loc, t) => { await loc.fill(''); await loc.type(t); await page.waitForTimeout(150); };

// Sem internet para o Banco Central nos testes: a taxa vem em % ao ano.
await page.route(/bcb\.gov\.br/, r => r.abort());
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t224-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

await page.click('#navegacao button:has-text("Investir")'); await page.waitForTimeout(1200);
conferir('1. Investir tem o cartão "Simular juros compostos"', await page.locator('#telaInvestimentos .cartao-simulador:has-text("Simular juros compostos")').count() === 1);
await page.click('#telaInvestimentos .cartao-simulador button:has-text("Simular")'); await page.waitForTimeout(900);

const campos = folha().locator('input.entrada');
await dinheiro(campos.nth(0), '100000');      // R$ 1.000,00
await dinheiro(campos.nth(1), '50000');       // R$ 500,00 por mês
await page.click('#folha .chip:has-text("% ao ano")');
await texto(campos.nth(2), '12');
await texto(campos.nth(3), '10');
await page.click('#folha .chip:has-text("anos")'); await page.waitForTimeout(400);
let r = limpo(await page.textContent('#folha .resultado-juros'));
conferir('2. R$ 1.000 + R$ 500/mês a 12% ao ano por 10 anos: R$ 114.070,87, sendo R$ 61.000,00 seus e R$ 53.070,87 de juros',
  /Em 10 anos você teria\s*R\$ 114\.070,87/.test(r) && /Seu dinheiro \(investido\)\s*R\$ 61\.000,00/.test(r) && /Juros ganhos\s*R\$ 53\.070,87/.test(r), r.slice(0, 220));
conferir('3. mostra o ano a ano', /Ano a ano/.test(r) && /Ano 1R\$ 7\.443,25/.test(r) && /Ano 10R\$ 114\.070,87/.test(r));
conferir('4. a taxa ao ano vira ao mês', /Dá 0,95% ao mês/.test(limpo(await folha().textContent())));

await page.click('#folha .chip:has-text("Descontar")'); await page.waitForTimeout(400);
r = limpo(await page.textContent('#folha .resultado-juros'));
conferir('5. descontando o imposto (15% passando de 2 anos) sobre os juros', /Em 10 anos você teria\s*R\$ 106\.110,24/.test(r) && /Imposto de renda \(15%\)\s*− R\$ 7\.960,63/.test(r), r.slice(0, 260));

await page.click('#folha .chip:has-text("meses")');
await texto(campos.nth(3), '6'); await page.waitForTimeout(400);
r = limpo(await page.textContent('#folha .resultado-juros'));
conferir('6. em meses: 6 meses, com 22,5% de imposto até 180 dias', /Em 6 meses você teria/.test(r) && /Imposto de renda \(22,5%\)/.test(r), r.slice(0, 200));
await page.screenshot({ path: dir + '/z224-juros.png', fullPage: true });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
