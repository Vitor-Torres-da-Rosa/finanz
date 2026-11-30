// Uber › Gastos numa tela só (pedido do Vitor em 01/12/2026): sem as abas
// Combustível e Extras; a rosca junta o combustível e as categorias das
// outras despesas; embaixo, cada categoria com o que foi gasto, e na
// manutenção a preventiva separada da corretiva; km por litro pelo painel.
// Também: orçamento nas anotações do carro e a estimativa de fazer tudo;
// o Resumo com a data de hoje e os dias só com gasto; e o cartão com o
// vencimento visível e o limite usado perto do valor.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));

let falhas = 0;
const conferir = (rotulo, ok, achado) => {
  if (!ok) falhas++;
  console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado));
};
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();
const folha = () => page.locator('#folha');
const tela = async () => limpo(await page.textContent('#telaInicio'));
const dialogo = async () => limpo(await page.textContent('#dialogoTitulo')) + ' | ' + limpo(await page.textContent('#dialogoTexto'));
const dinheiro = async (loc, digitos) => {
  await loc.click(); for (let i = 0; i < 12; i++) await loc.press('Backspace');
  await loc.type(digitos); await page.waitForTimeout(150);
};
const fecharFolhas = async () => {
  for (let i = 0; i < 5 && await page.locator('#folha.aberta').count(); i++) { await page.goBack(); await page.waitForTimeout(600); }
};
const aba = async (nome) => { await page.click('#telaInicio .abas-modulo button:has-text("' + nome + '")'); await page.waitForTimeout(800); };

await page.clock.setFixedTime(new Date(2026, 10, 30, 15, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t213-' + Math.random().toString(36).slice(2) + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

await page.evaluate(() => new Promise(res => {
  const s = Math.random().toString(36).slice(2);
  const R = (id, o) => Object.assign({ id: id + s, criadoEm: 1 }, o);
  const dados = { contas: [{ id: 'cc-' + s, nome: 'Banco Inter', tipo: 'Conta corrente', saldoInicial: 0 },
      { id: 'ct-' + s, nome: 'C6 Bank', tipo: 'Cartão de crédito', saldoInicial: 0, banco: 'c6', fechamento: 3, vencimento: 10, limite: 500000 }],
    lancamentos: [{ id: 'l1' + s, tipo: 'saida', valor: 120000, descricao: 'Mercado', categoria: 'Mercado', data: '2026-11-20', contaId: 'ct-' + s }],
    uberRegistros: [
      R('a0', { tipo: 'abastecimento', data: '2026-11-02', litros: 5, precoLitro: 600, valor: 3000, combustivel: 'Gasolina' }),
      R('a1', { tipo: 'abastecimento', data: '2026-11-05', litros: 15, precoLitro: 600, valor: 9000, odometro: 41000, combustivel: 'Gasolina' }),
      R('d1', { tipo: 'dia', data: '2026-11-06', hora: '20:00', valor: 30000, km: 150, viagens: 12, minutos: 300, plataforma: 'Uber' }),
      R('a2', { tipo: 'abastecimento', data: '2026-11-12', litros: 15, precoLitro: 600, valor: 9000, odometro: 41200, combustivel: 'Gasolina' }),
      R('m1', { tipo: 'despesa', data: '2026-11-12', valor: 24000, descricao: 'Troca de óleo e filtro', categoria: 'Manutenção' }),
      R('m2', { tipo: 'despesa', data: '2026-11-20', valor: 35000, descricao: 'Conserto da embreagem', categoria: 'Manutenção', manutencao: 'corretiva' }),
      R('l1', { tipo: 'despesa', data: '2026-11-15', valor: 4000, descricao: 'Lavagem completa', categoria: 'Lavagem' }),
      R('o1', { tipo: 'despesa', data: '2026-11-04', valor: 2500, descricao: 'Lâmpada do farol', categoria: 'Outros' })
    ],
    uberNotas: [
      { id: 'n1' + s, texto: 'Chapeação e pintura', data: '2026-11-30', km: 41200, situacao: 'pendente', resolvidaEm: '', orcamento: 80000, criadoEm: 1 },
      { id: 'n2' + s, texto: 'Suspensão completa', data: '2026-11-30', km: 41200, situacao: 'pendente', resolvidaEm: '', orcamento: 150000, criadoEm: 2 },
      { id: 'n3' + s, texto: 'Módulo do air-bag', data: '2026-11-30', km: 41200, situacao: 'pendente', resolvidaEm: '', criadoEm: 3 },
      { id: 'n4' + s, texto: 'Barulho no freio', data: '2026-11-10', km: 41000, situacao: 'resolvida', resolvidaEm: '2026-11-12', orcamento: 30000, criadoEm: 4 }
    ],
    uberTrocas: [ { id: 'tr' + s, chave: 'oleo', km: 41200, data: '2026-11-12', valor: 24000, obs: '', despesaId: 'm1' + s, criadoEm: 1 } ] };
  const f = new File([JSON.stringify({ app: 'finanz', dados })], 'b.json', { type: 'application/json' });
  const inp = document.getElementById('arquivoRestaurar');
  const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change'));
  setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);
await page.click('#navegacao button:has-text("Início")').catch(() => {}); await page.waitForTimeout(900);
await page.click('#telaInicio .segmentos button:has-text("Empreendedor")'); await page.waitForTimeout(900);
await page.click('#telaInicio [data-modulo="uber"]'); await page.waitForTimeout(900);
await aba('Gastos');

let t = await tela();
const abas = await page.evaluate(() => [...document.querySelectorAll('#telaInicio .abas-modulo')].map(a => a.textContent.replace(/\s+/g, ' ').trim()));
conferir('1. não tem mais as abas Combustível e Extras', !abas.some(a => /Combustível/.test(a) && /Extras/.test(a)), JSON.stringify(abas));
const comb = await page.evaluate(() => { const c = [...document.querySelectorAll('#telaInicio .gastos-uber-categoria')].find(x => /^Combustível/.test(x.querySelector('.cartao-titulo').textContent)); return c ? c.querySelector('.cartao-titulo').textContent.match(/R\$\s*([\d.,]+)/)[1] : ''; });
const leg = await page.evaluate(() => [...document.querySelectorAll('#telaInicio .cartao-destaque .legenda-item')].map(i => i.querySelector('.nome').textContent + '=' + i.querySelector('.val').textContent.replace(/\s+/g, ' ')));
conferir('2. a rosca junta o combustível e as categorias das outras despesas', leg.length === 4 && /^Manutenção=R\$ 590,00$/.test(leg[0]) && leg.some(l => /^Combustível=/.test(l)) && leg.some(l => l === 'Lavagem=R$ 40,00') && leg.some(l => l === 'Outros=R$ 25,00'), leg.join(' | '));
const cats = await page.evaluate(() => [...document.querySelectorAll('#telaInicio .gastos-uber-categoria .cartao-titulo')].map(x => x.textContent.split(' · ')[0]));
conferir('3. embaixo, cada categoria num cartão, da mais cara para a mais barata', cats[0] === 'Manutenção' && cats[1] === 'Combustível' && cats[2] === 'Lavagem' && cats[3] === 'Outros', cats.join(','));
const manut = await page.evaluate(() => { const c = document.querySelectorAll('#telaInicio .gastos-uber-categoria')[0];
  return { resumo: c.querySelector('.gastos-uber-resumo').textContent.replace(/\s+/g, ' '),
           linhas: [...c.querySelectorAll('.linha')].map(l => l.querySelector('.linha-acima').textContent + ' | ' + l.querySelector('.linha-sub').textContent) }; });
conferir('4. a manutenção separa preventiva (a troca de óleo da aba Manutenção) e corretiva', /Preventiva R\$ 240,00 · Corretiva R\$ 350,00/.test(manut.resumo), manut.resumo);
conferir('5. e cada linha diz o tipo e o que foi feito, com a data pequena em cima do valor',
  manut.linhas[0] === '20 nov | Corretiva · Conserto da embreagem' && manut.linhas[1] === '12 nov | Preventiva · Troca de óleo e filtro', manut.linhas.join(' / '));
conferir('6. o combustível mostra litros, média do litro e km por litro', /35,00 litros · média de R\$ 6,00 o litro/.test(t), (t.match(/Combustível · R\$[^C]{0,140}/) || [''])[0]);
const mp = limpo(await page.textContent('#telaInicio .media-painel'));
conferir('6b. km por litro pelo painel, só entre as leituras, e o botãozinho com o abastecimento sem painel',
  /^13,3 km\/l pelo painel: 200 km ÷ 15,00 L, de 05 nov a 12 nov\s*1$/.test(mp), mp);
await page.click('#telaInicio .botao-sem-painel'); await page.waitForTimeout(900);
const sp = limpo(await folha().textContent());
conferir('6c. o botãozinho mostra os abastecimentos sem o km do painel', /Sem o km do painel/.test(sp) && /5,00 L/.test(sp) && /02 nov/.test(sp), sp.slice(0, 200));
await fecharFolhas();
await page.screenshot({ path: dir + '/z213-gastos.png', fullPage: true });

// ---- lançar uma despesa corretiva ----
await page.click('#telaInicio button:has-text("+ Outra despesa")'); await page.waitForTimeout(900);
const visivel = async () => page.locator('#folha .campo-manutencao').isVisible();
conferir('7. na manutenção, aparece Preventiva ou Corretiva', await visivel() && /Preventiva\s*Corretiva/.test(limpo(await folha().textContent())));
await page.click('#folha .chip:has-text("Lavagem")'); await page.waitForTimeout(200);
const some = !(await visivel());
await page.click('#folha .chip:has-text("Manutenção")'); await page.waitForTimeout(200);
conferir('8. em outra categoria, a pergunta some; voltando para Manutenção, aparece de novo', some && await visivel());
await page.click('#folha .chip:has-text("Corretiva")');
await dinheiro(page.locator('#folha input').first(), '15000');
await page.fill('#folha input[placeholder="Ex.: troca de óleo"]', 'Pneu furado');
await page.screenshot({ path: dir + '/z213-form.png' });
await page.click('#folha button:has-text("Salvar despesa")'); await page.waitForTimeout(1200);
t = await tela();
conferir('9. a despesa nova entra na manutenção como corretiva', /Preventiva R\$ 240,00 · Corretiva R\$ 500,00/.test(t) && /Corretiva · Pneu furado/.test(t), (t.match(/Manutenção · .{0,120}/) || [''])[0]);

// ---- os botões não colam no cartão de baixo ----
const gap = await page.evaluate(() => { const a = document.querySelector('#telaInicio .acoes-duas'); const c = a.nextElementSibling;
  return Math.round(c.getBoundingClientRect().top - a.getBoundingClientRect().bottom); });
conferir('10. entre os botões e o cartão de baixo há espaço', gap >= 14, String(gap));

// ---- Resumo: a data de hoje e os dias só com gasto ----
await aba('Resumo');
t = await tela();
conferir('15. o Resumo diz de que dia é o "Hoje" e onde está o último registro',
  /Hoje · 30 nov/.test(t) && /O último registro foi em 06\/11\/2026/.test(t), (t.match(/Hoje.{0,40}/) || [''])[0]);
conferir('16. dia só com gasto diz isso, em vez de "0 corrida(s) · 0,0 km R$ 0,00"',
  /quinta, 12\/11\/2026\s*sem corridas · só gastos\s*− R\$ 330,00/.test(t) && !/0 corrida\(s\) · 0,0 km/.test(t), (t.match(/quinta, 12\/11.{0,60}/) || [''])[0]);

// ---- Manutenção: orçamento nas anotações e a estimativa de fazer tudo ----
await aba('Manutenção');
t = await tela();
conferir('11. a anotação com orçamento mostra o valor; a sem orçamento, pendente',
  /Chapeação e pintura.{0,40}R\$ 800,00\s*orçamento · pendente/.test(t) && /Módulo do air-bag.{0,40}pendente/.test(t), (t.match(/Anotações do carro.{0,300}/) || [''])[0]);
conferir('12. no fim, a estimativa de fazer tudo soma só as pendentes com orçamento',
  /Estimativa para fazer tudo\s*R\$ 2\.300,00/.test(t) && /1 anotação ainda sem orçamento fica fora da soma/.test(t), (t.match(/Estimativa.{0,100}/) || [''])[0]);
const gap2 = await page.evaluate(() => { const b = [...document.querySelectorAll('#telaInicio .acoes')].find(a => /Outro item de manutenção/.test(a.textContent));
  return Math.round(b.nextElementSibling.getBoundingClientRect().top - b.getBoundingClientRect().bottom); });
conferir('13. "+ Outro item de manutenção" não cola nas anotações', gap2 >= 14, String(gap2));
await page.locator('#telaInicio .linha:has-text("Módulo do air-bag")').click(); await page.waitForTimeout(900);
await dinheiro(page.locator('#folha .entrada-orcamento'), '45000');
await page.screenshot({ path: dir + '/z213-nota.png' });
await page.click('#folha button:has-text("Salvar anotação")'); await page.waitForTimeout(1200);
t = await tela();
conferir('14. com o orçamento do air-bag, a estimativa vira R$ 2.750,00 e o aviso some',
  /Estimativa para fazer tudo\s*R\$ 2\.750,00/.test(t) && !/sem orçamento fica fora/.test(t), (t.match(/Estimativa.{0,100}/) || [''])[0]);
await page.locator('#telaInicio .estimativa-conserto').scrollIntoViewIfNeeded();
await page.screenshot({ path: dir + '/z213-manutencao.png' });

// ---- o cartão: vencimento visível e o limite usado perto do valor ----
await page.click('#telaInicio .modulo-voltar'); await page.waitForTimeout(800);
await page.click('#telaInicio .segmentos button:has-text("Pessoal"), #telaInicio .segmentos button:first-child').catch(() => {}); await page.waitForTimeout(900);
const cart = await page.evaluate(() => { const l = [...document.querySelectorAll('#telaInicio .linha-dupla')].find(x => /C6 Bank/.test(x.textContent));
  return l ? { sub: l.querySelector('.vence-cartao').textContent, nota: (l.querySelector('.limite-usado') || {}).textContent || '' } : null; });
conferir('17. o cartão mostra o vencimento sem o ano e o limite usado embaixo do valor',
  cart && /^Vence em \d{2}\/\d{2}$/.test(cart.sub) && /^usado R\$\s*1\.200,00 · 24%$/.test(cart.nota), JSON.stringify(cart));
const lc = page.locator('#telaInicio .linha-dupla:has-text("C6 Bank")');
await lc.scrollIntoViewIfNeeded(); await lc.screenshot({ path: dir + '/z213-cartao.png' }).catch(() => {});

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
