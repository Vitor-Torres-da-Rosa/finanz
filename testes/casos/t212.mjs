// Uber (pedidos do Vitor em 01/12/2026): o cartão "Km rodados" conta o Uber
// do dia da primeira leitura do painel; o gráfico do histórico mostra as
// despesas; e o detalhamento das despesas fica em ordem de data.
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
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t212-' + Math.random().toString(36).slice(2) + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);

// Painel: 45.000 km em 01/11 e 45.400 km em 05/11, 30 L cada a R$ 6,00.
// No meio, 200 km no Uber. Óleo trocado aos 40.800 (vence aos 45.800: faltam
// 400), filtro de ar aos 36.000 (vence aos 46.000: faltam 600).
await page.evaluate(() => new Promise(res => {
  const s = Math.random().toString(36).slice(2);
  const R = (id, o) => Object.assign({ id: id + s, criadoEm: 1 }, o);
  const dados = { contas: [{ id: 'cc-' + s, nome: 'Banco Inter', tipo: 'Conta corrente', saldoInicial: 0 }], lancamentos: [],
    uberRegistros: [
      R('a1', { tipo: 'abastecimento', data: '2026-11-05', litros: 15, precoLitro: 572, valor: 8583, odometro: 241730, combustivel: 'Gasolina' }),
      R('d1', { tipo: 'dia', data: '2026-11-05', hora: '20:00', valor: 14039, km: 84.6, viagens: 10, minutos: 215, plataforma: 'Uber' }),
      R('d2', { tipo: 'dia', data: '2026-11-03', hora: '20:00', valor: 28691, km: 176.9, viagens: 19, minutos: 300, plataforma: 'Uber' }),
      R('a2', { tipo: 'abastecimento', data: '2026-11-12', litros: 15, precoLitro: 572, valor: 8584, odometro: 241923, combustivel: 'Gasolina' }),
      R('m1', { tipo: 'despesa', data: '2026-11-12', valor: 24117, descricao: 'Troca de óleo', categoria: 'Manutenção' }),
      R('a3', { tipo: 'abastecimento', data: '2026-11-28', litros: 30, precoLitro: 570, valor: 17105, odometro: 242339, combustivel: 'Gasolina' })
    ] };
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

// ---- Km rodados: o dia da primeira leitura (05/11) conta ----
let t = await tela();
conferir('1. o cartão se chama "Km rodados" e o Uber de 05/11 entra', /Km rodados · novembro/.test(t) && /No Uber entre as leituras\s*84,6 km/.test(t) && /Fora do Uber\s*524,4 km/.test(t),
  (t.match(/Km rodados.{0,160}/) || [''])[0]);
conferir('1b. mostra o Uber do mês inteiro e diz quais dias ficaram fora da conta do painel',
  /No Uber no mês\s*261,5 km/.test(t) && /176,9 km do Uber \(03 nov\) ficaram de fora: o painel só foi lançado a partir de 05\/11\/2026\./.test(t),
  (t.match(/No Uber no mês.{0,60}/) || [''])[0] + ' | ' + (t.match(/km do Uber \(.{0,160}/) || [''])[0]);

conferir('1c. sem nada lançado hoje, o topo do Resumo mostra o mês, e o cartão vazio de hoje some',
  /Resumo em novembro · nada lançado hoje \(30 nov\)\s*i?\s*Corridas\s*29\s*Distância\s*261,5 km\s*Faturamento\s*R\$ 427,30/.test(t) && !/Registros de hoje/.test(t),
  (t.match(/Resumo em.{0,140}/) || [t.slice(0, 200)])[0]);

// ---- o gráfico do histórico com despesas ----
const g = await page.evaluate(() => ({
  despesas: document.querySelectorAll('#telaInicio .barra-despesa').length,
  chave: [...document.querySelectorAll('#telaInicio .barras-chave span')].map(x => x.textContent.trim()).join(',')
}));
conferir('2. o gráfico mostra barras de despesas e a legenda Faturamento, Despesas, Lucro', g.despesas >= 3 && g.chave === 'Faturamento,Despesas,Lucro', JSON.stringify(g));
const col12 = page.locator('#telaInicio .barra-col').nth(11);
await col12.click(); await page.waitForTimeout(300);
const leg = limpo(await page.textContent('#telaInicio .barras-legenda'));
conferir('3. tocando no dia 12 (sem corrida, com abastecimento e manutenção), mostra as despesas do dia', /despesas R\$\s*327,01/.test(leg) && /lucro -R\$\s*327,01/.test(leg), leg);
await page.locator('#telaInicio .barras-caixa').first().screenshot({ path: dir + '/z212-grafico.png' }).catch(() => {});

// ---- o detalhamento das despesas em ordem de data ----
await page.locator('#telaInicio .tile.tocavel:has-text("Despesas")').first().click(); await page.waitForTimeout(1000);
const linhas = await page.evaluate(() => [...document.querySelectorAll('#folha .detalhe-uber-despesas .linha')].map(l => ({
  acima: (l.querySelector('.linha-acima') || {}).textContent || '',
  titulo: l.querySelector('.linha-titulo').textContent,
  sub: l.querySelector('.linha-sub').textContent
})));
const mes = { nov: '11' };
const datas = linhas.map(l => { const m = l.acima.match(/^(\d{2}) (\w{3})$/); return m ? (mes[m[2]] || '?') + '-' + m[1] : '?'; });
const emOrdem = datas.every((d, i) => d !== '?' && (i === 0 || d <= datas[i - 1]));
conferir('4. no detalhamento, as despesas vêm em ordem de data, da mais nova para a mais velha', linhas.length >= 4 && emOrdem, datas.join(' '));
const semData = linhas.every(l => !/\d{2}\/\d{2}\/\d{4}|· \d{2} \w{3}/.test(l.titulo + ' ' + l.sub));
conferir('5. a data fica pequena em cima do valor, não no nome nem embaixo dele', semData && linhas.some(l => l.titulo === 'Manutenção' && l.sub === 'Troca de óleo' && l.acima === '12 nov'),
  JSON.stringify(linhas.slice(0, 6)));
const tam = await page.evaluate(() => { const a = document.querySelector('#folha .linha-acima'); return a ? parseFloat(getComputedStyle(a).fontSize) : 0; });
conferir('6. a data em cima do valor é bem pequena', tam > 0 && tam <= 11, String(tam));
await page.screenshot({ path: dir + '/z212-detalhe.png' });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
