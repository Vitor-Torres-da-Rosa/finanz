// Faturas do cartão sempre por ordem (pedido do Vitor em 03/12/2026): a de
// dezembro (vence 07/12) fechou e não foi paga, mas a lista e a tela do
// cartão mostravam a de janeiro, a aberta. A que tem de ser paga primeiro
// aparece primeiro.
import { chromium, dir, amostras, ENDERECO } from '../comum.mjs';
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport:{width:390,height:844}, deviceScaleFactor:2 })).newPage();
page.on('pageerror', e => console.log('PAGEERROR:', e.message));
let falhas = 0;
const conferir = (rotulo, ok, achado) => { if (!ok) falhas++; console.log((ok ? 'ok   ' : 'FALHA') + ' · ' + rotulo + (achado === undefined ? '' : ' · ' + achado)); };
const limpo = (t) => (t || '').replace(/\s+/g, ' ').trim();
const folha = () => page.locator('#folha');

await page.clock.setFixedTime(new Date(2026, 11, 3, 10, 0, 0));
await page.goto(ENDERECO, { waitUntil:'networkidle' }); await page.waitForTimeout(400);
await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
await page.reload({ waitUntil:'networkidle' }); await page.waitForTimeout(1600);
await page.evaluate(() => { document.getElementById('entrada').scrollTop = 99999; });
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(500);
const c = page.locator('.ent-campo input');
await c.nth(0).fill('Vitor'); await c.nth(1).fill('t221-' + Date.now() + '-' + process.pid + '@exemplo.com'); await c.nth(3).fill('senha123');
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Continuar")'); await page.waitForTimeout(400);
await page.click('.btn-dourado:has-text("Criar minha conta")'); await page.waitForTimeout(3000);
await page.evaluate(() => new Promise(res => {
  const m = Math.random().toString(36).slice(2, 8);
  const dados = { contas:[{ id: m + '-cartao', nome:'Inter', tipo:'Cartão de crédito', saldoInicial:0, banco:'inter', fechamento:28, vencimento:7, limite:1269000 }],
    lancamentos:[
      { id: m + 'd1', tipo:'saida', valor: 296696, descricao:'LOJA DEZEMBRO', categoria:'Outros', data:'2026-12-07', fatura:'2026-11', contaId: m + '-cartao' },
      { id: m + 'j1', tipo:'saida', valor: 247409, descricao:'LOJA JANEIRO', categoria:'Outros', data:'2026-12-02', contaId: m + '-cartao' }
    ] };
  const f = new File([JSON.stringify({app:'finanz', dados})], 'b.json', {type:'application/json'});
  const inp = document.getElementById('arquivoRestaurar'); const dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files;
  inp.dispatchEvent(new Event('change')); setTimeout(() => res(true), 900);
}));
await page.click('#dialogoAcoes button:has-text("Restaurar")'); await page.waitForTimeout(3000);

await page.click('#navegacao button:has-text("Início")').catch(() => {}); await page.waitForTimeout(900);
const linha = limpo(await page.textContent('#telaInicio .linha-dupla:has(.vence-cartao)'));
conferir('1. na lista, o cartão mostra a fatura de dezembro (vence 07/12), que não foi paga', /Vence em 07\/12/.test(linha) && /R\$ 2\.966,96/.test(linha) && !/2\.474,09/.test(linha), linha);
await page.locator('#telaInicio .linha-alvo:has(.vence-cartao)').first().click(); await page.waitForTimeout(1500);
const topo = limpo(await page.textContent('#folha .cartao'));
conferir('2. na tela do cartão, primeiro a fatura a pagar (dezembro), e a de janeiro depois', /Fatura a pagar · dezembro de 2026\s*R\$ 2\.966,96/.test(topo) && /Depois dela, a de janeiro de 2027 \(R\$ 2\.474,09\) ainda está aberta/.test(topo), topo.slice(0, 300));
const ativa = limpo(await page.textContent('#folha .mes-fatura.ativa'));
conferir('3. a aba aberta é a de dezembro', /^dezembro/i.test(ativa), ativa);
await page.screenshot({ path: dir + '/z221-cartao.png' });
console.log(falhas ? falhas + ' falha(s)' : 'tudo certo');
await browser.close();
process.exit(falhas ? 1 : 0);
