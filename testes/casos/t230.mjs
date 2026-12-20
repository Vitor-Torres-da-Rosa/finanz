// Pedido do Vitor em 18/12/2026: no link do cliente, os pagamentos
// recebidos mostram o total de cada mês, do mais antigo (em cima) ao mais
// recente (embaixo), e "Mostrar detalhes" abre o dia e o valor de cada um.
// Depois: o mês é o de referência (vencimento da parcela paga), o detalhe
// diz "Pago em X · Parcela N de M · vencimento Y" e aparece a data do acordo.
// Dados fictícios.
import { chromium, dir, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();
const base = ENDERECO.replace(/index\.html.*$/, '');

// Monta o conteúdo cifrado do jeito que o app manda.
await page.goto(base + 'cliente.html', { waitUntil: 'domcontentloaded' });
const link = await page.evaluate(async () => {
  const b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const id = b64(crypto.getRandomValues(new Uint8Array(16)));
  const chave = crypto.getRandomValues(new Uint8Array(32));
  const d = { cliente: 'Cliente Exemplo', de: 'Fulana de Tal', resumo: { total: 4500000, pago: 1173500, falta: 3326500 }, pagamentos: [
    { data: '2026-12-15', valor: 50000, obs: 'Ciclano' }, { data: '2026-12-10', valor: 100000, obs: 'Ciclano' },
    { data: '2026-12-12', valor: 30000, obs: 'Fulano' }, { data: '2026-11-17', valor: 50000 },
    { data: '2026-11-01', valor: 50000 }, { data: '2026-09-02', valor: 300000, venc: '2026-08-17', numero: 1, total: 13 }],
    acordos: [{ nome: 'Investimento Exemplo', data: '2026-07-17' }] };
  const k = await crypto.subtle.importKey('raw', chave, { name: 'AES-GCM' }, false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cif = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(id) }, k, new TextEncoder().encode(JSON.stringify(d))));
  const tudo = new Uint8Array(12 + cif.length); tudo.set(iv); tudo.set(cif, 12);
  return { id, chave: b64(chave), dados: 'link1:' + b64(tudo) };
});
await page.route('**/rpc/ver_link_cliente', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ dados: link.dados }) }));
await page.goto('about:blank');
await page.goto(base + 'cliente.html#' + link.id + '.' + link.chave, { waitUntil: 'networkidle' }); await page.waitForTimeout(800);

const meses = await page.evaluate(() => [...document.querySelectorAll('.mes-cabeca')].map(e => e.textContent.replace(/\s+/g, ' ').trim()));
conferir('1. um total por mês, do mais antigo para o mais recente', meses.length === 3 &&
  /^Referente a agosto de 2026\s*1 pagamento\s*R\$ 3\.000,00$/.test(meses[0]) && /^Novembro de 2026\s*2 pagamentos\s*R\$ 1\.000,00$/.test(meses[1]) &&
  /^Dezembro de 2026\s*3 pagamentos\s*R\$ 1\.800,00$/.test(meses[2]), meses.join(' | '));
conferir('2. os detalhes começam fechados', await page.evaluate(() => [...document.querySelectorAll('.mes-detalhes')].every(e => e.hidden)));
await page.locator('.mes-pago').nth(2).locator('.mostrar-detalhes').click(); await page.waitForTimeout(300);
const det = limpo(await page.locator('.mes-pago').nth(2).locator('.mes-detalhes').textContent());
conferir('3. "Mostrar detalhes" abre o dia e o valor de cada pagamento, em ordem de data', /Pago em 10\/12\/2026\s*Ciclano\s*R\$ 1\.000,00\s*Pago em 12\/12\/2026\s*Fulano\s*R\$ 300,00\s*Pago em 15\/12\/2026\s*Ciclano\s*R\$ 500,00/.test(det), det);
conferir('4. o botão vira "Esconder detalhes"', /Esconder detalhes/.test(await page.locator('.mes-pago').nth(2).locator('.mostrar-detalhes').textContent()));
await page.locator('.mes-pago').nth(0).locator('.mostrar-detalhes').click(); await page.waitForTimeout(300);
const detRef = limpo(await page.locator('.mes-pago').nth(0).locator('.mes-detalhes').textContent());
conferir('5. pago em setembro, conta em agosto: mostra o dia pago, a parcela e o vencimento', /^Pago em 02\/09\/2026\s*Parcela 1 de 13 · vencimento 17\/08\/2026\s*R\$ 3\.000,00$/.test(detRef), detRef);
const acordo = limpo(await page.locator('.acordos').textContent().catch(() => ''));
conferir('6. aparece a data em que o acordo foi feito', acordo === 'Acordo feito em 17/07/2026 · Investimento Exemplo', acordo);
const vaza = await page.evaluate(() => [...document.querySelectorAll('.grade > div')].filter(b => { const v = b.querySelector('.v'); return v.getBoundingClientRect().right > b.getBoundingClientRect().right - 4 || v.scrollWidth > v.clientWidth; }).length);
conferir('7. no resumo, R$ 45.000,00 cabe na caixa (a caixa cresce com o número)', vaza === 0, vaza);
await page.locator('.cartao').first().screenshot({ path: dir + '/z230-cliente-resumo.png' });
await page.locator('.cartao:has(.mes-pago)').screenshot({ path: dir + '/z230-cliente-meses.png' });

console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
