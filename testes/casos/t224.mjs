// Simulador de juros compostos em Investir (pedidos do Vitor em 11/12/2026):
// valor inicial, aporte por mês, rentabilidade e prazo (anos, meses ou
// dias), e o app mostra a estimativa: quanto junta, quanto foi seu, quanto
// foram juros, o IOF e o imposto, quanto o valor renderia por mês e por ano
// e o custo de esperar. Também: o "i" das opções, a notícia da LCI/LCA no
// cartão de notícias e no sino, e o lembrete "O tempo é o bem mais precioso".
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
await page.clock.setFixedTime(new Date(2026, 11, 12, 10, 0, 0));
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

// O sino traz a notícia nova
await page.click('#telaInicio .marca-sino'); await page.waitForTimeout(900);
const sino = limpo(await folha().textContent());
conferir('0. o sino avisa da notícia da LCI e da LCA', /LCI e LCA vão pagar 5% de Imposto de Renda a partir de 2027/.test(sino) && /Ler a notícia/.test(sino), sino.slice(0, 200));
await page.goBack(); await page.waitForTimeout(700);
await page.click('#navegacao button:has-text("Investir")'); await page.waitForTimeout(1200);
const inv = limpo(await page.textContent('#telaInvestimentos'));
conferir('0b. o lembrete do tempo, com R$ 5 mil e R$ 10 mil e R$ 100 por mês',
  /O tempo é o bem mais precioso/.test(inv) && /R\$ 5 mil hoje\s*10 anos\s*R\$ 15,5 mil\s*20 anos\s*R\$ 48,2 mil\s*30 anos\s*R\$ 149,8 mil/.test(inv) &&
  /R\$ 10 mil hoje\s*10 anos\s*R\$ 31,1 mil\s*20 anos\s*R\$ 96,5 mil\s*30 anos\s*R\$ 299,6 mil/.test(inv) && /cada real vira 30/.test(inv) &&
  /dobra a cada 6,1 anos/.test(inv) && /R\$ 305,2 mil\s*em 30 anos · você pôs R\$ 36 mil/.test(inv) && !/13\.900/.test(inv), (inv.match(/O tempo.{0,500}/) || [''])[0]);
conferir('0c. o cartão de notícias com a da LCI e da LCA', /Notícias/.test(inv) && /LCI e LCA vão pagar 5%/.test(inv));
await page.locator('#telaInvestimentos .cartao-tempo').screenshot({ path: dir + '/z224-tempo.png' });
await page.click('#telaInvestimentos .cartao-noticias .linha:has-text("LCI e LCA")'); await page.waitForTimeout(900);
const noticia = limpo(await folha().textContent());
conferir('0d. a notícia abre com o que mudou e as fontes', /PL 6\.155\/2026/.test(noticia) && /31\/12\/2026 continuam isentos/.test(noticia) && /Não é IOF/.test(noticia) && /Fontes/.test(noticia), noticia.slice(0, 160));
await page.goBack(); await page.waitForTimeout(900);
conferir('1. Investir tem o cartão "Simular juros compostos"', await page.locator('#telaInvestimentos .cartao-simulador:has-text("Simular juros compostos")').count() === 1);
await page.click('#telaInvestimentos .cartao-simulador button:has-text("Simular")'); await page.waitForTimeout(900);
conferir('1b. "Como rende" e "Imposto" têm o i', await page.locator('#folha .dica-no-campo').count() === 2);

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
conferir('4b. quanto o valor final renderia por mês e por ano, e o custo de esperar 5 anos',
  /Rendendo a mesma taxa, esse valor geraria\s*Por mês\s*R\$ 1\.082,39\s*Por ano\s*R\$ 13\.688,50/.test(r) &&
  /Começando 5 anos depois, chegaria com R\$ 41\.932,98 antes do imposto: R\$ 72\.137,89 a menos/.test(r), r.slice(0, 600));
await page.click('#folha .chip:has-text("LCI e LCA de 2027")'); await page.waitForTimeout(400);
r = limpo(await page.textContent('#folha .resultado-juros'));
conferir('4c. LCI e LCA de 2027: 5% sobre os juros', /Em 10 anos você teria\s*R\$ 111\.417,33/.test(r) && /Imposto de renda \(5%\)\s*− R\$ 2\.653,54/.test(r), r.slice(0, 220));

await page.click('#folha .chip:has-text("CDB e Tesouro")'); await page.waitForTimeout(400);
r = limpo(await page.textContent('#folha .resultado-juros'));
conferir('5. descontando o imposto (15% passando de 2 anos) sobre os juros', /Em 10 anos você teria\s*R\$ 106\.110,24/.test(r) && /Imposto de renda \(15%\)\s*− R\$ 7\.960,63/.test(r), r.slice(0, 260));

await page.click('#folha .chip:has-text("meses")');
await texto(campos.nth(3), '6'); await page.waitForTimeout(400);
r = limpo(await page.textContent('#folha .resultado-juros'));
conferir('6. em meses: 6 meses, com 22,5% de imposto até 180 dias', /Em 6 meses você teria/.test(r) && /Imposto de renda \(22,5%\)/.test(r), r.slice(0, 200));
await page.click('#folha .chip:has-text("dias")');
await texto(campos.nth(3), '10'); await page.waitForTimeout(400);
r = limpo(await page.textContent('#folha .resultado-juros'));
conferir('7. em dias, com o IOF regressivo antes do imposto: 10 dias, 66% de IOF', /Em 10 dias você teria\s*R\$ 1\.000,82/.test(r) &&
  /IOF \(resgate em 10 dias, 66%\)\s*− R\$ 2,05/.test(r) && /Imposto de renda \(22,5%\)\s*− R\$ 0,24/.test(r), r.slice(0, 260));
await page.screenshot({ path: dir + '/z224-juros.png', fullPage: true });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
